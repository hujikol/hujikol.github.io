import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { SITE_PROFILE } from "@/lib/portfolio-data";
import {
  RESUME_MAX_BODY_BYTES,
  SlidingWindowRateLimiter,
  constantTimePasswordEquals,
  extractClientIp,
  isSameOriginHeaders,
  isValidPdfBytes,
  validateResumePasswordInput,
} from "@/lib/resume-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const rateLimiter = new SlidingWindowRateLimiter(5, 15 * 60 * 1000);
const RESUME_PDF_PATH = path.join(
  process.cwd(),
  "server-assets",
  SITE_PROFILE.resumeFileName,
);

const JSON_SECURITY_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};

function jsonError(
  status: number,
  message: string,
  extraHeaders?: Record<string, string>,
) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        ...JSON_SECURITY_HEADERS,
        ...extraHeaders,
      },
    },
  );
}

async function readBoundedText(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false }> {
  const declaredLen = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLen) && declaredLen > maxBytes) {
    return { ok: false };
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return { ok: true, text: "" };
  }

  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel();
          return { ok: false };
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, text: new TextDecoder("utf-8", { fatal: false }).decode(merged) };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request) {
  // 1. OWASP CSRF / cross-origin verification.
  if (!isSameOriginHeaders(request.headers)) {
    return jsonError(403, "Forbidden request origin.");
  }

  // 2. Enforce JSON content type.
  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
  if (!contentType.startsWith("application/json")) {
    return jsonError(415, "Unsupported content type.");
  }

  // 3. Per-IP sliding-window brute-force rate limit.
  const clientIp = extractClientIp(request.headers);
  const limit = rateLimiter.check(clientIp);
  if (!limit.allowed) {
    return jsonError(
      429,
      `Too many attempts. Please try again in ${Math.ceil(limit.retryAfterSec / 60)} minute(s).`,
      { "Retry-After": String(limit.retryAfterSec) },
    );
  }

  // 4. Read request body with strict byte cap to prevent payload DoS.
  const bodyResult = await readBoundedText(request, RESUME_MAX_BODY_BYTES);
  if (!bodyResult.ok) {
    return jsonError(413, "Request payload is too large.");
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(bodyResult.text);
  } catch {
    return jsonError(400, "Malformed JSON payload.");
  }

  // 5. Strict schema, length, Unicode NFC, and control-char validation.
  const validated = validateResumePasswordInput(parsedBody);
  if (!validated.ok) {
    return jsonError(400, validated.message);
  }

  // 6. Compare against Vercel environment variable (fail closed if not configured).
  const expectedPassword = (
    process.env.RESUME_ACCESS_PASSWORD ??
    process.env.RESUME_PASSWORD ??
    ""
  ).trim();

  if (!expectedPassword) {
    return jsonError(
      503,
      "Resume access password is not configured on this server yet.",
    );
  }

  // 7. Constant-time HMAC-SHA256 verification.
  const matches = constantTimePasswordEquals(
    validated.password,
    expectedPassword,
  );
  if (!matches) {
    const afterFailure = rateLimiter.recordFailure(clientIp);
    await delay(250);
    if (!afterFailure.allowed) {
      return jsonError(
        429,
        `Too many attempts. Please try again in ${Math.ceil(afterFailure.retryAfterSec / 60)} minute(s).`,
        { "Retry-After": String(afterFailure.retryAfterSec) },
      );
    }
    return jsonError(401, "Incorrect password. Please try again.");
  }

  rateLimiter.reset(clientIp);

  // 8. Stream verified PDF bytes from private server-assets directory.
  let pdfBytes: Buffer;
  try {
    pdfBytes = await fs.readFile(RESUME_PDF_PATH);
  } catch {
    return jsonError(500, "Resume document could not be loaded.");
  }

  if (!isValidPdfBytes(pdfBytes)) {
    return jsonError(500, "Resume document failed integrity validation.");
  }

  return new NextResponse(new Uint8Array(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${SITE_PROFILE.resumeFileName}"`,
      "Content-Length": String(pdfBytes.byteLength),
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      Pragma: "no-cache",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function GET() {
  return jsonError(405, "Method not allowed.", { Allow: "POST" });
}
