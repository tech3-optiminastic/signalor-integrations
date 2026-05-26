/**
 * Signalor middleware for Next.js.
 *
 * Detects requests from AI crawlers (GPTBot, ClaudeBot, PerplexityBot, etc.)
 * and stamps a ``x-signalor-ai-crawler`` header on the outgoing response so
 * downstream rendering (analytics, custom layouts) can react.
 *
 * Edge-runtime safe — no Node-only APIs, no `fetch` to the Signalor backend
 * from here. We never want to add request latency to user pages.
 */
import { NextResponse, type NextRequest } from "next/server";

// User-agent substrings of well-known AI crawlers. Kept conservative —
// matching too aggressively risks false positives on browser strings that
// embed "GPT" / "Claude" / "AI" as substrings (e.g. extension UAs).
const AI_CRAWLERS: { name: string; ua: RegExp }[] = [
  { name: "GPTBot", ua: /GPTBot/i },
  { name: "ChatGPT-User", ua: /ChatGPT-User/i },
  { name: "OAI-SearchBot", ua: /OAI-SearchBot/i },
  { name: "ClaudeBot", ua: /ClaudeBot/i },
  { name: "Claude-Web", ua: /Claude-Web/i },
  { name: "PerplexityBot", ua: /PerplexityBot/i },
  { name: "Perplexity-User", ua: /Perplexity-User/i },
  { name: "Google-Extended", ua: /Google-Extended/i },
  { name: "Bytespider", ua: /Bytespider/i },
  { name: "Applebot-Extended", ua: /Applebot-Extended/i },
  { name: "Meta-ExternalAgent", ua: /Meta-ExternalAgent/i },
  { name: "Amazonbot", ua: /Amazonbot/i },
  { name: "CCBot", ua: /CCBot/i },
  { name: "cohere-ai", ua: /cohere-ai/i },
];

export interface SignalorMiddlewareOptions {
  /**
   * Header name to stamp on the response when an AI crawler is detected.
   * Defaults to ``x-signalor-ai-crawler``. Set to ``false`` to disable
   * the header entirely (e.g. when piping detection to your own telemetry).
   */
  headerName?: string | false;
  /**
   * Called once per request when an AI crawler is detected. Use this to
   * record analytics, swap layouts, etc. Runs in the edge runtime.
   */
  onDetected?: (info: { name: string; userAgent: string; url: string }) => void;
}

export function signalorMiddleware(options: SignalorMiddlewareOptions = {}) {
  const headerName = options.headerName === false ? null : (options.headerName ?? "x-signalor-ai-crawler");

  return function middleware(request: NextRequest): NextResponse {
    const ua = request.headers.get("user-agent") ?? "";
    const match = ua ? AI_CRAWLERS.find((c) => c.ua.test(ua)) : undefined;

    const response = NextResponse.next();
    if (match) {
      if (headerName) {
        response.headers.set(headerName, match.name);
      }
      options.onDetected?.({ name: match.name, userAgent: ua, url: request.url });
    }
    return response;
  };
}

export { AI_CRAWLERS };
