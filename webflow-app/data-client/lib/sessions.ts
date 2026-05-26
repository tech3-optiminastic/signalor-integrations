/**
 * Tiny signed-cookie session.
 *
 * v1 trade-off: stores the Signalor API key + Webflow access token + site
 * id directly in a signed cookie. Works for a single-user, single-site
 * install during onboarding and demo. Before production we'll move
 * per-install state to a real DB row keyed by Webflow workspace ID and
 * keep only the session ID in the cookie.
 */

import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

import { env } from "./env";

const COOKIE_NAME = "sfw_session";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface Session {
  webflowAccessToken: string;
  signalorApiKey: string;
  siteId: string;
  siteUrl: string;
}

function sign(value: string): string {
  return createHmac("sha256", env.sessionSecret()).update(value).digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

export async function setSession(session: Session): Promise<void> {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const sig = sign(payload);
  const value = `${payload}.${sig}`;
  const store = await cookies();
  store.set(COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
  });
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  if (!safeEqualHex(sign(payload), sig)) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
