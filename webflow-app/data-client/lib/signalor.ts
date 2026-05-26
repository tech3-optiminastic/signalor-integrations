/**
 * Signalor backend client. The data-client is one consumer of the public API.
 *
 * Two layers of auth:
 *   - Dashboard endpoints (/api/keys/, /api/integrations/) use the
 *     `email` query convention — same as the rest of the dashboard.
 *   - Public endpoints (/api/v1/public/*) use the Bearer API key we mint
 *     at install time.
 */

import { env } from "./env";

export interface MintApiKeyResponse {
  id: number;
  name: string;
  environment: "live" | "test";
  key_prefix: string;
  key_last4: string;
  /** Plaintext returned exactly once at creation. */
  key: string;
}

export async function mintApiKey(name: string): Promise<MintApiKeyResponse> {
  const resp = await fetch(`${env.signalorApiBase()}/api/keys/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: env.signalorServiceEmail(),
      name,
      environment: "live",
    }),
  });
  if (!resp.ok) {
    throw new Error(
      `Signalor mintApiKey failed (${resp.status}): ${await resp.text()}`,
    );
  }
  return (await resp.json()) as MintApiKeyResponse;
}

export interface AnalysisSummary {
  slug: string;
  url: string;
  brand_name: string;
  country: string;
  run_type: string;
  status:
    | "pending"
    | "crawling"
    | "analyzing"
    | "scoring"
    | "complete"
    | "failed";
  progress: number;
  score: number | null;
  pillar_scores: Record<string, number | null>;
  recommendation_count: number;
  created_at: string;
  updated_at: string;
}

export interface Recommendation {
  id: number;
  pillar: string;
  priority: "critical" | "high" | "medium" | "low";
  title: string;
  description: string;
  action: string;
  impact_estimate: string;
  why: string;
  category: string;
}

async function publicApi<T>(
  apiKey: string,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const resp = await fetch(`${env.signalorApiBase()}/api/v1/public${path}`, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
  });
  if (!resp.ok) {
    throw new Error(`Signalor ${path} failed (${resp.status}): ${await resp.text()}`);
  }
  return (await resp.json()) as T;
}

export function startAnalysis(
  apiKey: string,
  url: string,
  brandName?: string,
): Promise<AnalysisSummary> {
  return publicApi<AnalysisSummary>(apiKey, "/analyses/", {
    method: "POST",
    body: JSON.stringify({
      url,
      run_type: "single_page",
      brand_name: brandName ?? "",
    }),
  });
}

export function getAnalysis(apiKey: string, slug: string): Promise<AnalysisSummary> {
  return publicApi<AnalysisSummary>(apiKey, `/analyses/${slug}/`);
}

export function getRecommendations(
  apiKey: string,
  slug: string,
): Promise<{ slug: string; status: string; recommendations: Recommendation[] }> {
  return publicApi(apiKey, `/analyses/${slug}/recommendations/`);
}
