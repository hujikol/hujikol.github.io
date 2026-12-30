import crypto from "node:crypto";

export const OPEN_RESUME_GATE_EVENT = "open-resume-gate";
export const RESUME_GATE_HEADER_NAME = "x-requested-with";
export const RESUME_GATE_HEADER_VALUE = "ResumeGate";

export const RESUME_PASSWORD_MIN_LENGTH = 1;
export const RESUME_PASSWORD_MAX_LENGTH = 128;
export const RESUME_MAX_BODY_BYTES = 1024;

// Reject ASCII control characters and null bytes per OWASP input validation guidelines.
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;

export type ResumeInputValidationResult =
  | { ok: true; password: string }
  | { ok: false; code: "INVALID_SCHEMA" | "EMPTY" | "TOO_LONG" | "INVALID_CHARS"; message: string };

export function validateResumePasswordInput(
  payload: unknown,
): ResumeInputValidationResult {
  if (
    payload === null ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    return {
      ok: false,
      code: "INVALID_SCHEMA",
      message: "Invalid request payload.",
    };
  }

  const record = payload as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length !== 1 || keys[0] !== "password") {
    return {
      ok: false,
      code: "INVALID_SCHEMA",
      message: "Invalid request payload.",
    };
  }

  const raw = record.password;
  if (typeof raw !== "string") {
    return {
      ok: false,
      code: "INVALID_SCHEMA",
      message: "Invalid request payload.",
    };
  }

  if (CONTROL_CHAR_RE.test(raw)) {
    return {
      ok: false,
      code: "INVALID_CHARS",
      message: "Password contains disallowed control characters.",
    };
  }

  const normalized = raw.normalize("NFC");
  if (normalized.length < RESUME_PASSWORD_MIN_LENGTH) {
    return {
      ok: false,
      code: "EMPTY",
      message: "Please enter the resume access password.",
    };
  }

  if (normalized.length > RESUME_PASSWORD_MAX_LENGTH) {
    return {
      ok: false,
      code: "TOO_LONG",
      message: `Password must be ${RESUME_PASSWORD_MAX_LENGTH} characters or fewer.`,
    };
  }

  return { ok: true, password: normalized };
}

/**
 * Constant-time equality using per-call random-keyed HMAC-SHA256 digests so
 * neither timing nor secret length leaks through timingSafeEqual.
 */
export function constantTimePasswordEquals(
  candidate: string,
  expected: string,
): boolean {
  if (!candidate || !expected) return false;
  const hmacKey = crypto.randomBytes(32);
  const candidateDigest = crypto
    .createHmac("sha256", hmacKey)
    .update(candidate.normalize("NFC"), "utf8")
    .digest();
  const expectedDigest = crypto
    .createHmac("sha256", hmacKey)
    .update(expected.normalize("NFC"), "utf8")
    .digest();

  return crypto.timingSafeEqual(candidateDigest, expectedDigest);
}

export function isSameOriginHeaders(headers: Headers): boolean {
  const customHeader = headers.get(RESUME_GATE_HEADER_NAME);
  if (customHeader !== RESUME_GATE_HEADER_VALUE) {
    return false;
  }

  const secFetchSite = headers.get("sec-fetch-site");
  if (
    secFetchSite &&
    secFetchSite !== "same-origin" &&
    secFetchSite !== "none"
  ) {
    return false;
  }

  const expectedHost = (
    headers.get("x-forwarded-host") ||
    headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim()
    .toLowerCase();

  const origin = headers.get("origin");
  if (origin && expectedHost) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost !== expectedHost) {
        return false;
      }
    } catch {
      return false;
    }
  } else if (!origin) {
    const referer = headers.get("referer");
    if (referer && expectedHost) {
      try {
        const refererHost = new URL(referer).host.toLowerCase();
        if (refererHost !== expectedHost) {
          return false;
        }
      } catch {
        return false;
      }
    }
  }

  return true;
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}

export interface RateLimitCheck {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export class SlidingWindowRateLimiter {
  private readonly maxAttempts: number;
  private readonly windowMs: number;
  private readonly maxBuckets: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(
    maxAttempts = 5,
    windowMs = 15 * 60 * 1000,
    maxBuckets = 10_000,
  ) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
    this.maxBuckets = maxBuckets;
  }

  private prune(key: string, now: number): number[] {
    const cutoff = now - this.windowMs;
    const prev = this.buckets.get(key);
    if (!prev) return [];
    const active = prev.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      this.buckets.delete(key);
    } else {
      this.buckets.set(key, active);
    }
    return active;
  }

  check(key: string, now = Date.now()): RateLimitCheck {
    const active = this.prune(key, now);
    if (active.length >= this.maxAttempts) {
      const oldest = active[0] ?? now;
      const retryAfterSec = Math.max(
        1,
        Math.ceil((oldest + this.windowMs - now) / 1000),
      );
      return { allowed: false, remaining: 0, retryAfterSec };
    }
    return {
      allowed: true,
      remaining: Math.max(0, this.maxAttempts - active.length),
      retryAfterSec: 0,
    };
  }

  recordFailure(key: string, now = Date.now()): RateLimitCheck {
    if (this.buckets.size >= this.maxBuckets && !this.buckets.has(key)) {
      const firstKey = this.buckets.keys().next().value;
      if (firstKey !== undefined) {
        this.buckets.delete(firstKey);
      }
    }
    const active = this.prune(key, now);
    active.push(now);
    this.buckets.set(key, active);
    return this.check(key, now);
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }
}

export function isValidPdfBytes(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}
