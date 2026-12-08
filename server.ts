import "dotenv/config";
import crypto from "crypto";
import express from "express";
import fs from "fs";
import type { Server } from "http";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

// Works in both ESM (`tsx server.ts` / `node server.ts`) and bundled CJS (Electron `.exe`)
const currentDir =
  typeof __dirname !== "undefined"
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));

// Shared Gemini SDK client (server-side only)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Persistent server-side storage directories (uses Windows AppData when running inside Electron)
function getStoragePaths() {
  const syncDir = process.env.ECHOFLOW_DATA_DIR
    ? path.resolve(process.env.ECHOFLOW_DATA_DIR, ".echoflow-sync")
    : path.resolve(currentDir, ".echoflow-sync");
  const vaultsDir = path.resolve(syncDir, "vaults");
  const usersFile = path.resolve(syncDir, "users.json");
  return { syncDir, vaultsDir, usersFile };
}

function ensureStorageDirs(): void {
  const { syncDir, vaultsDir } = getStoragePaths();
  if (!fs.existsSync(syncDir)) fs.mkdirSync(syncDir, { recursive: true });
  if (!fs.existsSync(vaultsDir)) fs.mkdirSync(vaultsDir, { recursive: true });
}

// --- Password Hashing (scrypt + constant-time comparison) ---
interface StoredUser {
  id: string;
  name: string;
  email: string; // normalized lowercase
  passwordSalt: string; // hex
  passwordHash: string; // hex
  createdAt: number;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function hashPassword(
  password: string,
  saltHex?: string,
): Promise<{ salt: string; hash: string }> {
  const salt = saltHex ?? crypto.randomBytes(16).toString("hex");
  return new Promise((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      64,
      { N: 16384, r: 8, p: 1 },
      (err, derived) => {
        if (err) reject(err);
        else resolve({ salt, hash: derived.toString("hex") });
      },
    );
  });
}

async function verifyPassword(
  password: string,
  user: StoredUser,
): Promise<boolean> {
  const { hash } = await hashPassword(password, user.passwordSalt);
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(user.passwordHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function readUsers(): StoredUser[] {
  try {
    const { usersFile } = getStoragePaths();
    if (!fs.existsSync(usersFile)) return [];
    const parsed = JSON.parse(fs.readFileSync(usersFile, "utf-8")) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredUser[]) : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]): void {
  ensureStorageDirs();
  const { usersFile } = getStoragePaths();
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2), "utf-8");
}

// --- Opaque Bearer Session Store (SHA-256 hashed tokens, 24h TTL) ---
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
interface SessionRecord {
  userId: string;
  expiresAt: number;
}
const activeSessions = new Map<string, SessionRecord>();

function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function createSession(userId: string): string {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  activeSessions.set(hashSessionToken(rawToken), {
    userId,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return rawToken;
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (typeof header !== "string" || !header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token.length > 0 && token.length <= 256 ? token : null;
}

function authenticateRequest(req: express.Request): StoredUser | null {
  const rawToken = extractBearerToken(req);
  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);
  const session = activeSessions.get(tokenHash);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(tokenHash);
    return null;
  }
  const user = readUsers().find((u) => u.id === session.userId);
  return user ?? null;
}

function toPublicUser(u: StoredUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    createdAt: u.createdAt,
  };
}

// Lightweight in-memory rate limiter for auth endpoints (25 req / 5 min per IP)
const authRateMap = new Map<string, number[]>();
const AUTH_WINDOW_MS = 5 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 25;

function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  const prev = (authRateMap.get(ip) ?? []).filter(
    (t) => now - t < AUTH_WINDOW_MS,
  );
  if (prev.length >= AUTH_MAX_ATTEMPTS) {
    authRateMap.set(ip, prev);
    return false;
  }
  prev.push(now);
  authRateMap.set(ip, prev);
  return true;
}

// --- Per-User Sync Vault Storage (strict path confinement) ---
interface SyncedNoteRecord {
  id: string;
  updatedAt: number;
  deleted?: boolean;
  data?: Record<string, unknown>;
}

interface ServerVault {
  notes: Record<string, SyncedNoteRecord>;
  lastSyncedAt: number;
}

function resolveUserVaultPath(userId: string): string {
  if (!UUID_RE.test(userId)) {
    throw new Error("Invalid user identifier");
  }
  const { vaultsDir } = getStoragePaths();
  const resolved = path.resolve(vaultsDir, `${userId}.json`);
  if (!resolved.startsWith(vaultsDir + path.sep)) {
    throw new Error("Resolved vault path outside base directory");
  }
  return resolved;
}

function readUserVault(userId: string): ServerVault {
  try {
    const filePath = resolveUserVaultPath(userId);
    if (!fs.existsSync(filePath)) {
      return { notes: {}, lastSyncedAt: Date.now() };
    }
    const parsed = JSON.parse(
      fs.readFileSync(filePath, "utf-8"),
    ) as ServerVault;
    if (!parsed || typeof parsed.notes !== "object") {
      return { notes: {}, lastSyncedAt: Date.now() };
    }
    return parsed;
  } catch {
    return { notes: {}, lastSyncedAt: Date.now() };
  }
}

function writeUserVault(userId: string, vault: ServerVault): void {
  ensureStorageDirs();
  const filePath = resolveUserVaultPath(userId);
  fs.writeFileSync(filePath, JSON.stringify(vault, null, 2), "utf-8");
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("permission_denied") ||
    lower.includes("403")
  ) {
    return {
      status: 403,
      message:
        "API access denied or key invalid. Please check or select a valid API key in Settings > Secrets.",
    };
  }
  if (
    lower.includes("resource_exhausted") ||
    lower.includes("429") ||
    lower.includes("quota")
  ) {
    return {
      status: 429,
      message:
        "Quota reached or billing required for gemini-4-carbon. Select a billing-enabled API key in Settings > Secrets to use high-thinking mode.",
    };
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return {
      status: 404,
      message: `Model endpoint unavailable: ${raw}`,
    };
  }
  return {
    status: 500,
    message: raw || "Failed to complete Gemini request.",
  };
}

export async function startServer(): Promise<{ server: Server; port: number }> {
  const preferredPort = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || "0.0.0.0";
  const isProd = process.env.NODE_ENV === "production";

  const app = express();
  app.use(express.json({ limit: "25mb" }));

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, timestamp: Date.now() });
  });

  // --- Authentication Routes ---
  app.post("/api/auth/signup", async (req, res) => {
    const ip = req.ip || "unknown";
    if (!checkAuthRateLimit(ip)) {
      res.status(429).json({
        error: "Too many attempts. Please wait a few minutes and try again.",
      });
      return;
    }

    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const emailRaw =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const password =
      typeof req.body?.password === "string" ? req.body.password : "";

    if (name.length < 2 || name.length > 80) {
      res
        .status(400)
        .json({ error: "Please enter your name (2–80 characters)." });
      return;
    }
    if (!EMAIL_RE.test(emailRaw) || emailRaw.length > 160) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res
        .status(400)
        .json({ error: "Password must be between 8 and 128 characters." });
      return;
    }

    const users = readUsers();
    if (users.some((u) => u.email === emailRaw)) {
      res.status(409).json({
        error: "An account with this email already exists. Try signing in.",
      });
      return;
    }

    const { salt, hash } = await hashPassword(password);
    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      name,
      email: emailRaw,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: Date.now(),
    };

    users.push(newUser);
    writeUsers(users);

    const token = createSession(newUser.id);
    res.status(201).json({
      token,
      user: toPublicUser(newUser),
    });
  });

  app.post("/api/auth/login", async (req, res) => {
    const ip = req.ip || "unknown";
    if (!checkAuthRateLimit(ip)) {
      res.status(429).json({
        error: "Too many attempts. Please wait a few minutes and try again.",
      });
      return;
    }

    const emailRaw =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const password =
      typeof req.body?.password === "string" ? req.body.password : "";

    if (!EMAIL_RE.test(emailRaw) || !password || password.length > 128) {
      res.status(400).json({ error: "Invalid email or password." });
      return;
    }

    const user = readUsers().find((u) => u.email === emailRaw);
    if (!user) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const valid = await verifyPassword(password, user);
    if (!valid) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const token = createSession(user.id);
    res.json({
      token,
      user: toPublicUser(user),
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    const rawToken = extractBearerToken(req);
    if (rawToken) {
      activeSessions.delete(hashSessionToken(rawToken));
    }
    res.json({ ok: true });
  });

  app.get("/api/auth/me", (req, res) => {
    const user = authenticateRequest(req);
    if (!user) {
      res.status(401).json({ error: "Not authenticated." });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  // --- Protected Per-User Sync Routes ---
  app.get("/api/sync/vault", (req, res) => {
    const user = authenticateRequest(req);
    if (!user) {
      res
        .status(401)
        .json({ error: "Sign in required to access cloud vault." });
      return;
    }
    const vault = readUserVault(user.id);
    res.json({
      notes: Object.values(vault.notes),
      lastSyncedAt: vault.lastSyncedAt,
    });
  });

  app.post("/api/sync/push", (req, res) => {
    const user = authenticateRequest(req);
    if (!user) {
      res
        .status(401)
        .json({ error: "Sign in required to save and sync notes." });
      return;
    }

    const incoming = Array.isArray(req.body?.changes)
      ? (req.body.changes as SyncedNoteRecord[])
      : [];
    const vault = readUserVault(user.id);
    let mergedCount = 0;

    for (const item of incoming) {
      if (
        !item ||
        typeof item.id !== "string" ||
        typeof item.updatedAt !== "number"
      )
        continue;
      if (item.id.length > 128 || !Number.isFinite(item.updatedAt)) continue;

      const existing = vault.notes[item.id];
      if (!existing || item.updatedAt >= existing.updatedAt) {
        vault.notes[item.id] = {
          id: item.id,
          updatedAt: item.updatedAt,
          deleted: Boolean(item.deleted),
          data: item.deleted ? undefined : item.data,
        };
        mergedCount += 1;
      }
    }

    vault.lastSyncedAt = Date.now();
    writeUserVault(user.id, vault);

    res.json({
      ok: true,
      mergedCount,
      lastSyncedAt: vault.lastSyncedAt,
      notes: Object.values(vault.notes),
    });
  });

  // Deep Thinking Mode via gemini-4-carbon with ThinkingLevel.HIGH (no maxOutputTokens)
  app.post("/api/ai/think", async (req, res) => {
    try {
      const prompt =
        typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
      const noteTitle =
        typeof req.body?.noteTitle === "string"
          ? req.body.noteTitle.trim()
          : "";
      const noteContent =
        typeof req.body?.noteContent === "string" ? req.body.noteContent : "";
      const workspaceContext =
        typeof req.body?.workspaceContext === "string"
          ? req.body.workspaceContext
          : "";

      if (!prompt) {
        res.status(400).json({
          error: "Please provide a question or instruction for deep thinking.",
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            "Gemini API key is not configured. Open Settings > Secrets to attach an API key for deep thinking.",
        });
        return;
      }

      const contextBlocks: string[] = [];
      if (noteTitle || noteContent) {
        contextBlocks.push(
          `ACTIVE NOTE TITLE: ${noteTitle || "Untitled"}\n\nACTIVE NOTE CONTENT:\n${noteContent.slice(0, 24000)}`,
        );
      }
      if (workspaceContext) {
        contextBlocks.push(
          `OTHER WORKSPACE NOTES (EXCERPTS):\n${workspaceContext.slice(0, 16000)}`,
        );
      }

      const fullPrompt =
        contextBlocks.length > 0
          ? `${contextBlocks.join("\n\n---\n\n")}\n\n---\n\nUSER REQUEST:\n${prompt}`
          : prompt;

      const response = await ai.models.generateContent({
        model: "gemini-4-carbon",
        contents: fullPrompt,
        config: {
          systemInstruction:
            "You are a rigorous analytical writing partner inside EchoFlow (Powered by Octesy). Reason deeply and thoroughly about the user’s notes and complex questions. Respond in clean, well-structured Markdown with clear headings, actionable insights, and zero filler.",
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
        },
      });

      const text = response.text ?? "";
      res.json({
        text,
        model: "gemini-4-carbon",
        thinkingLevel: "HIGH",
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Audio transcription via gemini-3.5-transcribe
  app.post("/api/ai/transcribe", async (req, res) => {
    try {
      const audioBase64 =
        typeof req.body?.audioBase64 === "string" ? req.body.audioBase64 : "";
      const mimeType =
        typeof req.body?.mimeType === "string"
          ? req.body.mimeType
          : "audio/webm";

      if (!audioBase64) {
        res.status(400).json({ error: "No audio payload received." });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            "Gemini API key is not configured. You can still use live browser dictation or add a key in Settings > Secrets.",
        });
        return;
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            {
              text: "Transcribe this audio accurately with natural punctuation and clean paragraph breaks. Return only the transcription text.",
            },
          ],
        },
      });

      res.json({ text: (response.text ?? "").trim() });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = process.env.ECHOFLOW_DIST_DIR
      ? path.resolve(process.env.ECHOFLOW_DIST_DIR)
      : path.resolve(currentDir, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  return new Promise((resolve, reject) => {
    const server = app.listen(preferredPort, host, () => {
      const addr = server.address();
      const activePort =
        addr && typeof addr === "object" ? addr.port : preferredPort;
      console.log(
        `EchoFlow server listening on http://localhost:${activePort} (bound to ${host}:${activePort})`,
      );
      resolve({ server, port: activePort });
    });

    server.on("error", (err: NodeJS.ErrnoException) => {
      // In embedded Electron mode, fall back to any free port if preferredPort is busy
      if (process.env.ECHOFLOW_EMBEDDED === "1" && err.code === "EADDRINUSE") {
        const fallback = app.listen(0, host, () => {
          const addr = fallback.address();
          const activePort =
            addr && typeof addr === "object" ? addr.port : preferredPort;
          resolve({ server: fallback, port: activePort });
        });
        fallback.on("error", reject);
      } else {
        reject(err);
      }
    });
  });
}

// Auto-start when run directly (`npm run dev` / `npm start`), skip when imported by Electron
if (process.env.ECHOFLOW_EMBEDDED !== "1") {
  startServer().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}
