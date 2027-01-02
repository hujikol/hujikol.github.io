import { createAiMarkdownResponse } from "@/lib/ai-markdown";

export function GET(): Response {
  return createAiMarkdownResponse();
}

export function HEAD(): Response {
  return createAiMarkdownResponse(process.env, { headOnly: true });
}
