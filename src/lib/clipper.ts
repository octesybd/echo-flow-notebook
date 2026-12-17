export interface SharedWebClipPayload {
  title: string;
  text: string;
  url: string;
}

export type ClipperDestination = "inbox" | "reading";

const TRACKING_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "mc_cid",
  "mc_eid",
  "igshid",
  "si",
  "ref",
]);

export function cleanSharedUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (
        TRACKING_PARAMS.has(key.toLowerCase()) ||
        key.toLowerCase().startsWith("utm_")
      ) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.toString();
  } catch {
    return "";
  }
}

export function extractDomainLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

/**
 * Inspects URL query parameters passed via Android Web Share Target
 * (`/?share-target=1&title=...&text=...&url=...`) or direct deep-link params.
 * Also extracts URLs embedded inside Android's `text` parameter when `url` is empty.
 */
export function consumeIncomingWebShare(): SharedWebClipPayload | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const hasShare =
    params.get("share-target") === "1" ||
    params.has("url") ||
    params.has("text") ||
    (params.has("title") && params.get("quick") !== "1");

  if (!hasShare) return null;

  const rawTitle = (params.get("title") ?? "").trim();
  let rawText = (params.get("text") ?? "").trim();
  let rawUrl = (params.get("url") ?? "").trim();

  // Android apps frequently put the URL inside `text` instead of `url`
  if (!rawUrl && rawText) {
    const urlMatch = rawText.match(/https?:\/\/[^\s<>()]+/i);
    if (urlMatch?.[0]) {
      rawUrl = urlMatch[0];
      rawText = rawText.replace(urlMatch[0], "").trim();
    }
  }

  const cleanedUrl = cleanSharedUrl(rawUrl);

  // Clean URL bar without reloading page
  try {
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete("share-target");
    nextUrl.searchParams.delete("title");
    nextUrl.searchParams.delete("text");
    nextUrl.searchParams.delete("url");
    window.history.replaceState(
      {},
      document.title,
      nextUrl.pathname + nextUrl.search + nextUrl.hash,
    );
  } catch {
    // Ignore history restrictions
  }

  if (!rawTitle && !rawText && !cleanedUrl) return null;

  return {
    title: rawTitle || extractDomainLabel(cleanedUrl) || "Web Clip",
    text: rawText,
    url: cleanedUrl,
  };
}

export function buildClippedMarkdown(input: {
  title: string;
  url: string;
  text: string;
  destination: ClipperDestination;
}): {
  noteTitle: string;
  markdown: string;
  tags: string[];
  preferredCategory: string;
} {
  const cleanedUrl = cleanSharedUrl(input.url);
  const domain = extractDomainLabel(cleanedUrl);
  const title =
    input.title.trim() ||
    (domain ? `Clipped from ${domain}` : "") ||
    input.text.trim().split(/\r?\n/)[0]?.slice(0, 64) ||
    "Clipped Note";

  const lines: string[] = [];

  if (cleanedUrl) {
    lines.push(`> [!NOTE] Source Bookmark`);
    lines.push(
      `> **[${domain || cleanedUrl}](${cleanedUrl})** · Clipped ${new Date().toLocaleDateString()}`,
    );
    lines.push("");
  }

  const body = input.text.trim();
  if (body) {
    if (input.destination === "reading") {
      lines.push("## Excerpt & Highlights");
      const quoted = body
        .split(/\r?\n/)
        .map((l) => (l.trim() ? `> ${l}` : ">"))
        .join("\n");
      lines.push(quoted);
      lines.push("");
      lines.push("## Key Takeaways");
      lines.push("- [ ] Review highlights");
      lines.push("- ");
    } else {
      lines.push(body);
      lines.push("");
      if (cleanedUrl) {
        lines.push("## Action Items");
        lines.push("- [ ] Process inbox clip");
      }
    }
  } else if (cleanedUrl) {
    lines.push("## Reading Notes");
    lines.push("- [ ] Read and summarize key ideas");
    lines.push("");
  }

  const tags =
    input.destination === "reading"
      ? ["reading", "clipped", ...(domain ? [domain.split(".")[0]] : [])]
      : ["inbox", "clipped"];

  return {
    noteTitle: title,
    markdown: lines.join("\n").trim(),
    tags: tags.filter(Boolean).slice(0, 5),
    preferredCategory: input.destination === "reading" ? "Research" : "Ideas",
  };
}
