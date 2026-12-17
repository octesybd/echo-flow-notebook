import JSZip from "jszip";
import { jsPDF } from "jspdf";
import type {
  CustomColorScheme,
  EncryptedPayload,
  Note,
  NoteFolder,
} from "../types";
import { decryptText, encryptText } from "./crypto";
import { getFontOption, resolvePalette } from "./palettes";

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "untitled-note"
  );
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function markdownToSimpleXhtml(md: string): string {
  const lines = md.split(/\r?\n/);
  const out: string[] = [];
  let inList = false;

  const formatInline = (text: string): string => {
    let s = escapeXml(text);
    s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\*(.+?)\*/g, "<em>$1</em>");
    s = s.replace(/`(.+?)`/g, "<code>$1</code>");
    return s;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
      continue;
    }
    if (line.startsWith("### ")) {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
      out.push(`<h3>${formatInline(line.slice(4))}</h3>`);
    } else if (line.startsWith("## ")) {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
      out.push(`<h2>${formatInline(line.slice(3))}</h2>`);
    } else if (line.startsWith("# ")) {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
      out.push(`<h1>${formatInline(line.slice(2))}</h1>`);
    } else if (line.startsWith("> ")) {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
      out.push(
        `<blockquote><p>${formatInline(line.slice(2))}</p></blockquote>`,
      );
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      const item = line
        .slice(2)
        .replace(/^\[x\]\s*/i, "☑ ")
        .replace(/^\[\s\]\s*/, "☐ ");
      out.push(`<li>${formatInline(item)}</li>`);
    } else if (line.startsWith("```")) {
      continue;
    } else {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
      out.push(`<p>${formatInline(line)}</p>`);
    }
  }
  if (inList) out.push("</ul>");
  return out.join("\n");
}

export function exportNoteAsMarkdown(note: Note, content: string): void {
  const header = `---\ntitle: "${note.title.replace(/"/g, '\\"')}"\ncategory: "${note.category}"\ntags: [${note.tags.map((t) => `"${t}"`).join(", ")}]\nupdated: "${new Date(note.updatedAt).toISOString()}"\napp: "EchoFlow — Powered by Octesy"\n---\n\n`;
  const blob = new Blob([`${header}# ${note.title}\n\n${content}`], {
    type: "text/markdown;charset=utf-8",
  });
  triggerDownload(blob, `${safeSlug(note.title)}.md`);
}

export function exportNoteAsTxt(note: Note, content: string): void {
  const text = `${note.title}\n${"=".repeat(Math.min(note.title.length, 60))}\nCategory: ${note.category} | Updated: ${new Date(note.updatedAt).toLocaleString()}\n\n${content}\n\n— Exported from EchoFlow (Powered by Octesy)\n`;
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  triggerDownload(blob, `${safeSlug(note.title)}.txt`);
}

export function exportNoteAsHtml(
  note: Note,
  content: string,
  customSchemes: CustomColorScheme[],
): void {
  const palette = resolvePalette(note.color, customSchemes);
  const font = getFontOption(note.font);
  const body = markdownToSimpleXhtml(content);
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeXml(note.title)} — EchoFlow</title>
  <style>
    body {
      margin: 0;
      padding: 48px 24px;
      background: ${palette.lightBg};
      color: ${palette.lightText};
      font-family: ${font.cssFamily};
      line-height: ${note.lineHeight};
      font-size: ${note.fontSize}px;
    }
    article { max-width: 720px; margin: 0 auto; }
    header { margin-bottom: 32px; border-bottom: 1px solid ${palette.lightBorder}; padding-bottom: 16px; }
    .meta { font-size: 13px; color: ${palette.lightMuted}; font-family: system-ui, sans-serif; }
    blockquote { padding: 12px 18px; background: rgba(0,0,0,0.05); border-radius: 8px; font-style: italic; }
    code { font-family: monospace; background: rgba(0,0,0,0.07); padding: 2px 6px; border-radius: 4px; }
    footer { margin-top: 48px; font-size: 12px; color: ${palette.lightMuted}; font-family: system-ui, sans-serif; }
  </style>
</head>
<body>
  <article>
    <header>
      <h1>${escapeXml(note.title)}</h1>
      <div class="meta">${escapeXml(note.category)} · ${new Date(note.updatedAt).toLocaleDateString()}</div>
    </header>
    ${body}
    <footer>Exported from EchoFlow — Powered by Octesy</footer>
  </article>
</body>
</html>`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  triggerDownload(blob, `${safeSlug(note.title)}.html`);
}

export function exportNoteAsPdf(note: Note, content: string): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 52;
  const maxWidth = pageWidth - margin * 2;
  let y = 60;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(20, 22, 26);
  const titleLines = doc.splitTextToSize(
    note.title || "Untitled Note",
    maxWidth,
  ) as string[];
  doc.text(titleLines, margin, y);
  y += titleLines.length * 28 + 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(110, 116, 128);
  const metaLine = `${note.category}  ·  ${new Date(note.updatedAt).toLocaleDateString()}${note.tags.length ? `  ·  ${note.tags.join(", ")}` : ""}`;
  doc.text(metaLine, margin, y);
  y += 16;

  doc.setDrawColor(215, 218, 224);
  doc.line(margin, y, pageWidth - margin, y);
  y += 24;

  const lines = content.split(/\r?\n/);
  doc.setTextColor(32, 35, 42);

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      y += 10;
      continue;
    }

    let fontSize = 11.5;
    let isBold = false;
    let text = trimmed;

    if (trimmed.startsWith("# ")) {
      fontSize = 17;
      isBold = true;
      text = trimmed.slice(2);
      y += 6;
    } else if (trimmed.startsWith("## ")) {
      fontSize = 14.5;
      isBold = true;
      text = trimmed.slice(3);
      y += 5;
    } else if (trimmed.startsWith("### ")) {
      fontSize = 12.5;
      isBold = true;
      text = trimmed.slice(4);
      y += 4;
    } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      text = `•  ${trimmed
        .slice(2)
        .replace(/^\[x\]\s*/i, "[done] ")
        .replace(/^\[\s\]\s*/, "[ ] ")}`;
    } else if (trimmed.startsWith("> ")) {
      text = `"${trimmed.slice(2)}"`;
    }

    text = text
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\*(.+?)\*/g, "$1")
      .replace(/`(.+?)`/g, "$1");
    doc.setFont("helvetica", isBold ? "bold" : "normal");
    doc.setFontSize(fontSize);

    const wrapped = doc.splitTextToSize(text, maxWidth) as string[];
    const lineHeight = fontSize * 1.48;

    for (const wLine of wrapped) {
      if (y + lineHeight > pageHeight - 54) {
        doc.addPage();
        y = 56;
      }
      doc.text(wLine, margin, y);
      y += lineHeight;
    }
    y += 4;
  }

  // Quiet footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(140, 146, 156);
    doc.text(`EchoFlow — Powered by Octesy`, margin, pageHeight - 28);
    doc.text(`${p} / ${totalPages}`, pageWidth - margin - 26, pageHeight - 28);
  }

  doc.save(`${safeSlug(note.title)}.pdf`);
}

export async function exportNoteAsEpub(
  note: Note,
  content: string,
): Promise<void> {
  const zip = new JSZip();
  const uuid = `urn:uuid:${note.id}-${note.createdAt}`;
  const updatedIso = new Date(note.updatedAt)
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z");
  const titleEsc = escapeXml(note.title || "Untitled Note");
  const bodyXhtml = markdownToSimpleXhtml(content);

  // mimetype MUST be uncompressed first entry per EPUB 3 spec
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });

  zip.file(
    "META-INF/container.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`,
  );

  zip.file(
    "OEBPS/styles.css",
    `body { font-family: Georgia, serif; line-height: 1.65; margin: 1.5em; color: #1b1d21; }
h1, h2, h3 { font-family: sans-serif; line-height: 1.25; }
.meta { color: #666; font-size: 0.85em; margin-bottom: 1.5em; }
blockquote { border-left: 2px solid #999; padding-left: 1em; font-style: italic; }
code { font-family: monospace; background: #eee; padding: 0.1em 0.3em; }`,
  );

  zip.file(
    "OEBPS/nav.xhtml",
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en">
<head><title>Contents</title></head>
<body>
  <nav epub:type="toc">
    <h1>Contents</h1>
    <ol><li><a href="chapter1.xhtml">${titleEsc}</a></li></ol>
  </nav>
</body>
</html>`,
  );

  zip.file(
    "OEBPS/chapter1.xhtml",
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>${titleEsc}</title>
  <link rel="stylesheet" type="text/css" href="styles.css"/>
</head>
<body>
  <h1>${titleEsc}</h1>
  <p class="meta">${escapeXml(note.category)} · ${new Date(note.updatedAt).toLocaleDateString()} · EchoFlow (Powered by Octesy)</p>
  ${bodyXhtml}
</body>
</html>`,
  );

  zip.file(
    "OEBPS/content.opf",
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="BookId">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="BookId">${escapeXml(uuid)}</dc:identifier>
    <dc:title>${titleEsc}</dc:title>
    <dc:language>en</dc:language>
    <dc:creator>EchoFlow — Powered by Octesy</dc:creator>
    <meta property="dcterms:modified">${updatedIso}</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="css" href="styles.css" media-type="text/css"/>
    <item id="chap1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chap1"/>
  </spine>
</package>`,
  );

  const blob = await zip.generateAsync({
    type: "blob",
    mimeType: "application/epub+zip",
  });
  triggerDownload(blob, `${safeSlug(note.title)}.epub`);
}

export interface VaultExportData {
  notes: Note[];
  folders?: NoteFolder[];
  customPalettes: CustomColorScheme[];
}

interface EncryptedVaultFile {
  app: string;
  format: "echoflow-encrypted-vault";
  version: 2;
  exportedAt: string;
  payload: EncryptedPayload;
}

export function exportVaultJson(
  notes: Note[],
  customPalettes: CustomColorScheme[],
  folders?: NoteFolder[],
): void {
  const payload = {
    app: "EchoFlow — Powered by Octesy",
    version: 2,
    exportedAt: new Date().toISOString(),
    notes,
    folders: folders ?? [],
    customPalettes,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `echoflow-vault-${stamp}.echoflow.json`);
}

export async function buildEncryptedVaultEnvelopeString(
  data: VaultExportData,
  passphrase: string,
  options?: { compact?: boolean; stripAttachments?: boolean },
): Promise<string> {
  const sanitizedNotes = options?.stripAttachments
    ? data.notes.map((n) => ({ ...n, attachments: [], snapshots: undefined }))
    : data.notes;
  const plainJson = JSON.stringify({
    app: "EchoFlow — Powered by Octesy",
    version: 2,
    exportedAt: new Date().toISOString(),
    notes: sanitizedNotes,
    folders: data.folders ?? [],
    customPalettes: data.customPalettes,
  });
  const payload = await encryptText(plainJson, passphrase);
  const envelope: EncryptedVaultFile = {
    app: "EchoFlow — Powered by Octesy",
    format: "echoflow-encrypted-vault",
    version: 2,
    exportedAt: new Date().toISOString(),
    payload,
  };
  return options?.compact
    ? JSON.stringify(envelope)
    : JSON.stringify(envelope, null, 2);
}

export async function exportEncryptedVault(
  data: VaultExportData,
  passphrase: string,
  extension: "echoflow" | "echovault" = "echoflow",
): Promise<void> {
  const serialized = await buildEncryptedVaultEnvelopeString(data, passphrase);
  const blob = new Blob([serialized], {
    type: "application/octet-stream",
  });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `echoflow-vault-${stamp}.${extension}`);
}

export function splitQrTransferChunks(
  rawEnvelope: string,
  chunkSize = 1100,
): string[] {
  if (rawEnvelope.length <= chunkSize) {
    return [`EFQR:1/1:${rawEnvelope}`];
  }
  const total = Math.ceil(rawEnvelope.length / chunkSize);
  const chunks: string[] = [];
  for (let i = 0; i < total; i += 1) {
    chunks.push(
      `EFQR:${i + 1}/${total}:${rawEnvelope.slice(i * chunkSize, (i + 1) * chunkSize)}`,
    );
  }
  return chunks;
}

export function parseQrTransferChunk(raw: string): {
  index: number;
  total: number;
  body: string;
} | null {
  const trimmed = raw.trim();
  if (trimmed.startsWith("EFQR:")) {
    const match = trimmed.match(/^EFQR:(\d+)\/(\d+):([\s\S]+)$/);
    if (!match) return null;
    return {
      index: parseInt(match[1], 10),
      total: parseInt(match[2], 10),
      body: match[3],
    };
  }
  if (trimmed.startsWith("{")) {
    return { index: 1, total: 1, body: trimmed };
  }
  return null;
}

export async function parseVaultBackup(
  rawText: string,
  passphrase?: string,
): Promise<VaultExportData> {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    throw new Error("Invalid backup file format.");
  }

  if (parsed.format === "echoflow-encrypted-vault" && parsed.payload) {
    if (!passphrase) {
      throw new Error("PASSPHRASE_REQUIRED");
    }
    const decrypted = await decryptText(
      parsed.payload as EncryptedPayload,
      passphrase,
    );
    parsed = JSON.parse(decrypted) as Record<string, unknown>;
  }

  if (!Array.isArray(parsed.notes)) {
    throw new Error("Backup does not contain valid EchoFlow notes.");
  }

  return {
    notes: parsed.notes as Note[],
    folders: Array.isArray(parsed.folders)
      ? (parsed.folders as NoteFolder[])
      : [],
    customPalettes: Array.isArray(parsed.customPalettes)
      ? (parsed.customPalettes as CustomColorScheme[])
      : [],
  };
}

export async function exportNotesAsZip(notes: Note[]): Promise<void> {
  const zip = new JSZip();
  const used = new Set<string>();
  for (const n of notes) {
    const folder = safeSlug(n.category || "general");
    let base = safeSlug(n.title || "untitled");
    let key = `${folder}/${base}.md`;
    let i = 2;
    while (used.has(key)) {
      key = `${folder}/${base}-${i++}.md`;
    }
    used.add(key);
    const body = n.isEncrypted
      ? "_Encrypted note — unlock inside EchoFlow to view plaintext._"
      : n.content;
    const header = `---\ntitle: "${n.title.replace(/"/g, '\\"')}"\ncategory: "${n.category}"\ntags: [${n.tags.map((t) => `"${t}"`).join(", ")}]\nupdated: "${new Date(n.updatedAt).toISOString()}"\n---\n\n`;
    zip.file(key, `${header}# ${n.title}\n\n${body}`);
  }
  const blob = await zip.generateAsync({ type: "blob" });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `echoflow-notes-${stamp}.zip`);
}

export function exportNotesAsCombinedPdf(notes: Note[]): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 52;
  const maxWidth = pageWidth - margin * 2;

  notes.forEach((note, idx) => {
    if (idx > 0) doc.addPage();
    let y = 60;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(20, 22, 26);
    const tLines = doc.splitTextToSize(
      note.title || "Untitled Note",
      maxWidth,
    ) as string[];
    doc.text(tLines, margin, y);
    y += tLines.length * 25 + 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(110, 116, 128);
    doc.text(
      `${note.category}  ·  ${new Date(note.updatedAt).toLocaleDateString()}`,
      margin,
      y,
    );
    y += 14;
    doc.setDrawColor(215, 218, 224);
    doc.line(margin, y, pageWidth - margin, y);
    y += 22;

    const text = note.isEncrypted
      ? "[Encrypted note — unlock inside EchoFlow to export plaintext.]"
      : note.content || "(Empty note)";
    doc.setFontSize(11);
    doc.setTextColor(32, 35, 42);
    const wrapped = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of wrapped) {
      if (y + 16 > pageHeight - 52) {
        doc.addPage();
        y = 56;
      }
      doc.text(line, margin, y);
      y += 16;
    }
  });

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`echoflow-bundle-${stamp}.pdf`);
}
