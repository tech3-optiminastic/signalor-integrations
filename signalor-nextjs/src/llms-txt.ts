/**
 * Drop-in route handler for /llms.txt.
 *
 * Usage:
 *   // app/llms.txt/route.ts
 *   export { GET } from "@signalor/nextjs/llms-txt";
 *
 * Fetches the latest template from Signalor on first request, caches it
 * for the build (returning revalidated copies via Next's data cache).
 */
import { publicApi } from "./client";
import { assertConfig, resolveConfig } from "./config";

interface RegisterResponse {
  llms_txt_template: string;
}

const CACHE_REVALIDATE_SECONDS = 60 * 60; // 1h

export async function GET(): Promise<Response> {
  const config = resolveConfig();
  assertConfig(config, "/llms.txt route");

  try {
    // Note: publicApi() uses native fetch, so Next's data cache picks it up.
    // Setting next.revalidate via init isn't ergonomic here; the 1h TTL is
    // good enough because /register itself is cheap on the server side.
    const data = await publicApi<RegisterResponse>(config, "/nextjs/register/", {
      method: "POST",
      body: {},
    });
    return new Response(data.llms_txt_template, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": `public, max-age=${CACHE_REVALIDATE_SECONDS}, s-maxage=${CACHE_REVALIDATE_SECONDS}`,
      },
    });
  } catch {
    // Fail open: serve a minimal stub so AI crawlers always get *something*.
    // Better a thin file than a 5xx that gets indexed as "site broken."
    return new Response("# llms.txt\n\n# Signalor unreachable — minimal fallback served.\n", {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
