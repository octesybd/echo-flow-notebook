/**
 * Offline Ed25519 License Key Verification for EchoFlow Pro (Octesy)
 *
 * Key format: EFP1.<base64url(JSON payload)>.<base64url(64-byte Ed25519 signature)>
 * Payload example:
 *   { "licensee": "Rahman Studio", "email": "hi@example.com", "tier": "pro", "edition": "lifetime", "issuedAt": "2026-12-23" }
 *
 * Private signing keys are NEVER shipped inside the app. Only the SPKI/raw public key is embedded here.
 * To issue keys for bKash / Nagad / Rocket / Lemon Squeezy orders, generate an Ed25519 keypair offline
 * with Node's `crypto.generateKeyPairSync('ed25519')`, replace `ECHOFLOW_LICENSE_PUBLIC_KEY_B64` with your
 * raw 32-byte base64url public key (last 32 bytes of SPKI DER), and sign payloads offline.
 */

export interface LicensePayload {
  licensee: string;
  email?: string;
  tier: "pro" | "founder" | "team";
  edition?: "lifetime" | "annual" | "pack";
  packId?: string;
  issuedAt: string;
  expiresAt?: string;
}

export interface ActivatedLicense {
  key: string;
  payload: LicensePayload;
  verifiedAt: number;
  method: "ed25519";
}

const LICENSE_STORAGE_KEY = "echoflow_license_v1";

// Replace with your production Ed25519 raw public key (base64url, 32 bytes) before issuing commercial keys.
// Example placeholder public key (zero private key embedded in client).
export const ECHOFLOW_LICENSE_PUBLIC_KEY_B64 =
  "MCowBQYDK2VwAyEANAKmxMImjUQAq7nHacVVBBxx2ckgwhl_vsIWr8vVVzc";

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(input.length / 4) * 4, "=");
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function bytesToUtf8(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

function toArrayBuffer(view: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return copy.buffer;
}

export function loadActivatedLicense(): ActivatedLicense | null {
  try {
    const raw = window.localStorage.getItem(LICENSE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActivatedLicense;
    if (!parsed?.key || !parsed?.payload?.licensee || !parsed?.payload?.tier)
      return null;
    if (
      parsed.payload.expiresAt &&
      Date.now() > Date.parse(parsed.payload.expiresAt)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearActivatedLicense(): void {
  try {
    window.localStorage.removeItem(LICENSE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export async function verifyAndActivateLicense(
  rawKey: string,
  customSpkiPublicKeyB64?: string,
): Promise<
  { ok: true; license: ActivatedLicense } | { ok: false; error: string }
> {
  const cleaned = rawKey.trim().replace(/\s+/g, "");
  const parts = cleaned.split(".");
  if (parts.length !== 3 || parts[0] !== "EFP1") {
    return {
      ok: false,
      error:
        'Invalid key format. EchoFlow Pro keys start with "EFP1." followed by payload and signature.',
    };
  }

  const [, payloadB64, sigB64] = parts;
  let payload: LicensePayload;
  let sigBytes: Uint8Array;

  try {
    const payloadBytes = base64UrlToBytes(payloadB64);
    payload = JSON.parse(bytesToUtf8(payloadBytes)) as LicensePayload;
    sigBytes = base64UrlToBytes(sigB64);
  } catch {
    return {
      ok: false,
      error: "Could not decode license payload or signature.",
    };
  }

  if (
    !payload ||
    typeof payload.licensee !== "string" ||
    !payload.licensee.trim()
  ) {
    return { ok: false, error: "License payload is missing licensee name." };
  }
  if (!["pro", "founder", "team"].includes(payload.tier)) {
    return { ok: false, error: "License tier is invalid." };
  }
  if (sigBytes.length !== 64) {
    return { ok: false, error: "Ed25519 signature must be exactly 64 bytes." };
  }
  if (payload.expiresAt) {
    const exp = Date.parse(payload.expiresAt);
    if (Number.isFinite(exp) && Date.now() > exp) {
      return {
        ok: false,
        error: `This license expired on ${payload.expiresAt}.`,
      };
    }
  }

  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    return {
      ok: false,
      error: "Web Crypto API is unavailable in this environment.",
    };
  }

  try {
    const spkiBytes = base64UrlToBytes(
      (customSpkiPublicKeyB64 || ECHOFLOW_LICENSE_PUBLIC_KEY_B64).trim(),
    );
    const keyFormat: "spki" | "raw" = spkiBytes.length === 32 ? "raw" : "spki";
    const cryptoKey = await subtle.importKey(
      keyFormat,
      toArrayBuffer(spkiBytes),
      { name: "Ed25519" },
      false,
      ["verify"],
    );

    const signedData = new TextEncoder().encode(`EFP1.${payloadB64}`);
    const valid = await subtle.verify(
      { name: "Ed25519" },
      cryptoKey,
      toArrayBuffer(sigBytes),
      toArrayBuffer(signedData),
    );

    if (!valid) {
      return {
        ok: false,
        error:
          "Signature verification failed. Check that the license key matches Octesy’s public key.",
      };
    }

    const license: ActivatedLicense = {
      key: cleaned,
      payload,
      verifiedAt: Date.now(),
      method: "ed25519",
    };

    window.localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(license));
    return { ok: true, license };
  } catch {
    return {
      ok: false,
      error:
        "Ed25519 verification is unsupported or the public key format is invalid in this browser.",
    };
  }
}

export const OFFLINE_KEYGEN_SNIPPET = `// Run offline on your own PC (Node 20+) — NEVER commit the private key!
const crypto = require('crypto');
const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
console.log('PUBLIC_SPKI_B64URL:', publicKey.export({ type: 'spki', format: 'der' }).toString('base64url'));

const payload = Buffer.from(JSON.stringify({
  licensee: 'Customer Name',
  email: 'buyer@example.com',
  tier: 'pro',
  edition: 'lifetime',
  issuedAt: new Date().toISOString().slice(0, 10)
})).toString('base64url');
const sig = crypto.sign(null, Buffer.from('EFP1.' + payload), privateKey).toString('base64url');
console.log('LICENSE_KEY:', 'EFP1.' + payload + '.' + sig);`;
