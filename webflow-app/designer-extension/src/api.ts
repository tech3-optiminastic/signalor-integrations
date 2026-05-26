/**
 * Thin client for the data-client (Next.js backend). The extension only
 * talks to data-client; data-client talks to Signalor.
 *
 * `credentials: "include"` is required so the signed session cookie set by
 * the OAuth callback travels with the request. The data-client must allow
 * the extension origin in CORS (see next.config.ts headers()).
 */

const DATA_CLIENT_BASE =
  (import.meta.env.VITE_DATA_CLIENT_BASE as string | undefined) ??
  "http://localhost:3001";

export interface SessionInfo {
  connected: boolean;
  site?: { id: string; url: string };
}

export interface AnalysisSummary {
  slug: string;
  url: string;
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
  updated_at: string;
}

export interface Recommendation {
  id: number;
  pillar: string;
  priority: "critical" | "high" | "medium" | "low";
  title: string;
  action: string;
  impact_estimate: string;
}

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(`${DATA_CLIENT_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!resp.ok) {
    throw new Error(`${path} failed (${resp.status})`);
  }
  return (await resp.json()) as T;
}

export function getSession(): Promise<SessionInfo> {
  return json<SessionInfo>("/api/session");
}

export function getAnalysis(
  slug: string,
): Promise<{ summary: AnalysisSummary; recommendations: Recommendation[] }> {
  return json(`/api/analysis?slug=${encodeURIComponent(slug)}`);
}

export function startAnalysis(): Promise<AnalysisSummary> {
  return json<AnalysisSummary>("/api/analysis", { method: "POST" });
}

export function installUrl(): string {
  return `${DATA_CLIENT_BASE}/api/auth/webflow`;
}
