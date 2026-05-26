import { NextRequest, NextResponse } from "next/server";

import { env } from "@/lib/env";
import { setSession } from "@/lib/sessions";
import { mintApiKey, startAnalysis } from "@/lib/signalor";
import {
  bestSiteUrl,
  exchangeCodeForToken,
  listSites,
} from "@/lib/webflow";

export const runtime = "nodejs";

/**
 * GET /api/auth/webflow/callback?code=...&state=...
 *
 * Steps:
 *   1. Validate state nonce against the cookie set in /api/auth/webflow.
 *   2. Exchange code for an access token.
 *   3. Pull the installer's sites; pick the first one (multi-site picker TBD).
 *   4. Mint a Signalor API key for this install.
 *   5. Kick off an initial analysis so the Designer Extension has data on
 *      first render.
 *   6. Store everything in a signed session cookie and redirect into the
 *      Webflow Designer where our extension takes over.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) {
    return errorRedirect("missing_code_or_state");
  }

  const expectedState = request.cookies.get("sfw_oauth_state")?.value;
  if (!expectedState || expectedState !== state) {
    return errorRedirect("invalid_state");
  }

  let accessToken: string;
  try {
    const tokens = await exchangeCodeForToken(code);
    accessToken = tokens.access_token;
  } catch {
    return errorRedirect("token_exchange_failed");
  }

  let site;
  try {
    const sites = await listSites(accessToken);
    if (sites.length === 0) return errorRedirect("no_sites");
    site = sites[0];
  } catch {
    return errorRedirect("list_sites_failed");
  }

  const siteUrl = bestSiteUrl(site);

  // Mint a per-install API key so this site's analyses are billed to a
  // distinct identity in Signalor (also keeps revocation surgical).
  let apiKey: string;
  try {
    const mint = await mintApiKey(`Webflow · ${site.displayName}`);
    apiKey = mint.key;
  } catch {
    return errorRedirect("mint_api_key_failed");
  }

  // Fire-and-forget: kick off an initial analysis. The Designer Extension
  // polls for status; if this fails, the user can retry from the panel.
  startAnalysis(apiKey, siteUrl, site.displayName).catch(() => {});

  await setSession({
    webflowAccessToken: accessToken,
    signalorApiKey: apiKey,
    siteId: site.id,
    siteUrl,
  });

  // Send the user back into the Webflow Designer. Webflow opens the
  // extension automatically on next launch once the app is installed.
  return NextResponse.redirect(env.designerExtensionUri());
}

function errorRedirect(reason: string): NextResponse {
  // Land back on the install page with the reason, so the user can retry.
  const target = new URL("/", env.designerExtensionUri());
  target.searchParams.set("error", reason);
  return NextResponse.redirect(target.toString());
}
