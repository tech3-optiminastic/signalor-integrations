import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";

import { env } from "@/lib/env";

export const runtime = "nodejs";

/**
 * POST /api/webhooks/signalor
 *
 * Inbound webhook from Signalor. We verify the HMAC signature and persist
 * the latest delivery so the Designer Extension can render fresh data
 * without polling.
 *
 * v1 storage: in-memory only — enough to demo the wiring. v2 will write to
 * a real store keyed by site so a deploy restart doesn't drop the cache.
 */
const lastDelivery: { event?: string; payload?: unknown; at?: string } = {};

function verifySignature(timestamp: string, body: string, signatureHeader: string): boolean {
  const expected = createHmac("sha256", env.signalorWebhookSecret())
    .update(`${timestamp}.${body}`)
    .digest("hex");
  const provided = signatureHeader.replace(/^sha256=/, "");
  if (expected.length !== provided.length) return false;
  try {
    return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(provided, "hex"));
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get("x-signalor-signature") ?? "";
  const timestamp = request.headers.get("x-signalor-timestamp") ?? "";
  const event = request.headers.get("x-signalor-event") ?? "";

  // Read body as text so the signature check sees exactly the bytes Signalor signed.
  const body = await request.text();

  if (!signature || !timestamp || !verifySignature(timestamp, body, signature)) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  lastDelivery.event = event;
  lastDelivery.payload = payload;
  lastDelivery.at = new Date().toISOString();

  return NextResponse.json({ ok: true });
}

export function GET() {
  return NextResponse.json(lastDelivery);
}
