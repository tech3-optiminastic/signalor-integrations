import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";

import { buildAuthorizeUrl } from "@/lib/webflow";

export const runtime = "nodejs";

/**
 * GET /api/auth/webflow
 *
 * Kick off the Webflow OAuth flow. We generate a `state` nonce, stash it in
 * a short-lived cookie, and redirect the user to Webflow's consent screen.
 * The callback handler validates the nonce before trusting the returned code.
 */
export async function GET() {
  const state = randomBytes(24).toString("hex");
  const authorizeUrl = buildAuthorizeUrl(state);

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set("sfw_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 10 * 60,
    path: "/",
  });
  return response;
}
