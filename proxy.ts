import { NextResponse, type NextRequest } from "next/server";
import {
  createAiMarkdownResponse,
  prefersMarkdownResponse,
  resolveMarkdownAlternatePath,
} from "./lib/ai-markdown";
import { isProductionIndexingEnabled } from "./lib/seo";

const SKIPPED_PREFIXES = ["/_next/", "/_vercel/", "/api/"] as const;

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    SKIPPED_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    pathname.endsWith("/opengraph-image") ||
    pathname.endsWith("/twitter-image") ||
    pathname === "/opengraph-image" ||
    pathname === "/twitter-image"
  ) {
    return NextResponse.next();
  }

  const isSafeReadMethod = request.method === "GET" || request.method === "HEAD";
  if (isSafeReadMethod && prefersMarkdownResponse(request.headers.get("accept"))) {
    return createAiMarkdownResponse(process.env, {
      headOnly: request.method === "HEAD",
    });
  }

  const response = NextResponse.next();
  const alternateMdPath = resolveMarkdownAlternatePath(pathname);

  const existingVary = response.headers.get("Vary");
  if (!existingVary) {
    response.headers.set("Vary", "Accept");
  } else if (!existingVary.toLowerCase().includes("accept")) {
    response.headers.set("Vary", `${existingVary}, Accept`);
  }

  response.headers.set(
    "Link",
    `<${alternateMdPath}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"; type="text/markdown"`,
  );

  response.headers.set(
    "X-Robots-Tag",
    isProductionIndexingEnabled()
      ? "noai, noimageai"
      : "noindex, nofollow, noai, noimageai",
  );

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|_vercel|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|llms\\.txt|favicon\\.ico|icon\\.png|.*\\.(?:md|png|jpg|jpeg|svg|webp|gif|ico|css|js|map|woff|woff2|pdf|xml|txt|json)$).*)",
  ],
};
