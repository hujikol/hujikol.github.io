export type ProjectTextSegment =
  | { kind: "text"; text: string }
  | { kind: "link"; text: string; href: string };

const URL_AND_PR_PATTERN =
  /(https?:\/\/[^\s<>()]+)|(#\d{2,6}\b)|(\b(?:[a-z0-9-]+\.)+(?:org|com|dev|io|net|id|app|site|xyz|gov|edu)(?:\/[^\s<>()]*)?\b)/gi;

const TRAILING_PUNCT = /[.,;:!?)]+$/;

/**
 * Tokenizes project detail prose into plain text and clickable external links
 * (explicit http/https URLs, bare domain URLs like parokibrayut.org, and
 * repository pull-request references like #1238 when prRepoUrl is provided).
 */
export function tokenizeProjectText(
  text: string,
  options?: { prRepoUrl?: string },
): ProjectTextSegment[] {
  if (!text) return [];
  const prRepoUrl = options?.prRepoUrl?.replace(/\/+$/, "");
  const segments: ProjectTextSegment[] = [];
  let lastIndex = 0;

  URL_AND_PR_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = URL_AND_PR_PATTERN.exec(text)) !== null) {
    const raw = match[0];
    const start = match.index;
    const fullUrl = match[1];
    const prRef = match[2];
    const bareDomain = match[3];

    if (prRef && !prRepoUrl) {
      continue;
    }

    if (start > lastIndex) {
      segments.push({ kind: "text", text: text.slice(lastIndex, start) });
    }

    if (prRef && prRepoUrl) {
      const prNum = prRef.slice(1);
      segments.push({
        kind: "link",
        text: prRef,
        href: `${prRepoUrl}/${prNum}`,
      });
      lastIndex = start + raw.length;
      continue;
    }

    const cleaned = raw.replace(TRAILING_PUNCT, "");
    const suffix = raw.slice(cleaned.length);
    const href = fullUrl
      ? cleaned
      : bareDomain
        ? `https://${cleaned}`
        : cleaned;

    segments.push({ kind: "link", text: cleaned, href });
    if (suffix) {
      segments.push({ kind: "text", text: suffix });
    }
    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    segments.push({ kind: "text", text: text.slice(lastIndex) });
  }

  return segments;
}
