import { NextResponse } from "next/server";

import { getSession } from "@/lib/sessions";
import { getAnalysis, getRecommendations, startAnalysis } from "@/lib/signalor";

export const runtime = "nodejs";

/**
 * GET /api/analysis
 *
 * Returns the most recent score + top recommendations for the connected site.
 * Slug discovery: in v1 we always start a fresh analysis on install and store
 * its slug in the session. v2 will track a "current run" per site.
 */
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "not_connected" }, { status: 401 });
  }

  const slug = new URL(request.url).searchParams.get("slug");
  if (!slug) {
    return NextResponse.json({ error: "missing_slug" }, { status: 400 });
  }

  try {
    const [summary, recs] = await Promise.all([
      getAnalysis(session.signalorApiKey, slug),
      getRecommendations(session.signalorApiKey, slug),
    ]);
    return NextResponse.json({
      summary,
      recommendations: recs.recommendations.slice(0, 3),
    });
  } catch (exc) {
    return NextResponse.json(
      { error: "signalor_unreachable", detail: String(exc) },
      { status: 502 },
    );
  }
}

/**
 * POST /api/analysis
 *
 * Triggers a fresh analysis for the connected site. Returns the new slug so
 * the extension can poll it.
 */
export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "not_connected" }, { status: 401 });
  }

  try {
    const summary = await startAnalysis(session.signalorApiKey, session.siteUrl);
    return NextResponse.json(summary, { status: 201 });
  } catch (exc) {
    return NextResponse.json(
      { error: "signalor_unreachable", detail: String(exc) },
      { status: 502 },
    );
  }
}
