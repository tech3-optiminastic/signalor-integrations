import { NextResponse } from "next/server";

import { getSession } from "@/lib/sessions";

export const runtime = "nodejs";

/**
 * GET /api/session
 *
 * The Designer Extension calls this on mount to find out:
 *   - whether the workspace has installed/authorized the app
 *   - the current site URL we'll analyze
 *
 * Cookies are scoped to the data-client origin, so the extension iframe must
 * be served from the same site OR include credentials and we must allow CORS.
 * See next.config.ts for the CORS headers we set on /api/*.
 */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ connected: false });
  }
  return NextResponse.json({
    connected: true,
    site: {
      id: session.siteId,
      url: session.siteUrl,
    },
  });
}
