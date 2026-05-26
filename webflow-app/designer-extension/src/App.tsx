import { useCallback, useEffect, useState } from "react";

import {
  getAnalysis,
  getSession,
  installUrl,
  startAnalysis,
  type AnalysisSummary,
  type Recommendation,
  type SessionInfo,
} from "./api";

type Phase = "loading" | "disconnected" | "connected";

export function App() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [summary, setSummary] = useState<AnalysisSummary | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  // Boot: load session info + (if connected) the most recent analysis.
  useEffect(() => {
    (async () => {
      try {
        const s = await getSession();
        setSession(s);
        if (!s.connected) {
          setPhase("disconnected");
          return;
        }
        // v1: kick off a fresh analysis on mount so the first paint always
        // has something to poll. v2 will reuse the latest slug from server.
        const fresh = await startAnalysis();
        setSlug(fresh.slug);
        setSummary(fresh);
        setPhase("connected");
      } catch (exc) {
        setError(String(exc));
        setPhase("disconnected");
      }
    })();
  }, []);

  // Poll analysis status while it's running.
  useEffect(() => {
    if (!slug) return;
    if (summary?.status === "complete" || summary?.status === "failed") return;

    let cancelled = false;
    const interval = window.setInterval(async () => {
      try {
        const { summary: s, recommendations: r } = await getAnalysis(slug);
        if (cancelled) return;
        setSummary(s);
        setRecommendations(r);
      } catch {
        /* keep polling — transient errors shouldn't kill the loop */
      }
    }, 5_000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [slug, summary?.status]);

  const onReanalyze = useCallback(async () => {
    setStarting(true);
    setError(null);
    try {
      const fresh = await startAnalysis();
      setSlug(fresh.slug);
      setSummary(fresh);
      setRecommendations([]);
    } catch (exc) {
      setError(String(exc));
    } finally {
      setStarting(false);
    }
  }, []);

  if (phase === "loading") {
    return <Shell><p style={{ color: "var(--muted)" }}>Loading…</p></Shell>;
  }

  if (phase === "disconnected") {
    return (
      <Shell>
        <p style={{ marginBottom: 16, lineHeight: 1.5 }}>
          Connect your Webflow workspace to see your site&rsquo;s GEO score
          and recommendations here.
        </p>
        {error ? (
          <p style={{ color: "var(--bad)", fontSize: 12, marginBottom: 16 }}>
            {error}
          </p>
        ) : null}
        <a
          href={installUrl()}
          target="_blank"
          rel="noreferrer"
          style={{ textDecoration: "none" }}
        >
          <button className="primary" style={{ width: "100%" }}>
            Connect Webflow
          </button>
        </a>
      </Shell>
    );
  }

  return (
    <Shell>
      <SiteHeader url={session?.site?.url} />
      <Score summary={summary} />
      <Pillars summary={summary} />
      <TopRecommendations
        recs={recommendations}
        loading={summary?.status !== "complete"}
      />
      <button
        onClick={onReanalyze}
        disabled={starting || (summary?.status !== "complete" && summary?.status !== "failed")}
        style={{ width: "100%", marginTop: 12 }}
      >
        {starting ? "Starting…" : "Re-analyze"}
      </button>
      {error ? (
        <p style={{ color: "var(--bad)", fontSize: 12, marginTop: 8 }}>{error}</p>
      ) : null}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        padding: 16,
        minHeight: "100vh",
        boxSizing: "border-box",
        background: "var(--bg)",
      }}
    >
      <h1 style={{ fontSize: 14, fontWeight: 600, margin: 0, marginBottom: 12 }}>
        Signalor GEO
      </h1>
      {children}
    </div>
  );
}

function SiteHeader({ url }: { url?: string }) {
  if (!url) return null;
  return (
    <p style={{ color: "var(--muted)", fontSize: 11, marginBottom: 12 }}>
      <code>{url}</code>
    </p>
  );
}

function Score({ summary }: { summary: AnalysisSummary | null }) {
  if (!summary) return null;
  const score = summary.score;
  const color =
    score == null ? "var(--muted)" : score >= 70 ? "var(--good)" : score >= 40 ? "var(--warn)" : "var(--bad)";

  return (
    <div
      style={{
        background: "var(--panel)",
        border: "1px solid var(--border)",
        borderRadius: 8,
        padding: 16,
        marginBottom: 12,
      }}
    >
      <p style={{ margin: 0, color: "var(--muted)", fontSize: 11, marginBottom: 6 }}>
        Overall score
      </p>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <span style={{ fontSize: 32, fontWeight: 600, color }}>
          {score == null ? "—" : score.toFixed(1)}
        </span>
        <span style={{ color: "var(--muted)", fontSize: 12 }}>/ 100</span>
      </div>
      <p style={{ margin: "8px 0 0", color: "var(--muted)", fontSize: 11 }}>
        Status: {summary.status} {summary.status !== "complete" ? `(${summary.progress}%)` : null}
      </p>
    </div>
  );
}

function Pillars({ summary }: { summary: AnalysisSummary | null }) {
  if (!summary || summary.status !== "complete") return null;
  const entries = Object.entries(summary.pillar_scores).filter(
    ([, v]) => v !== null,
  ) as [string, number][];
  if (entries.length === 0) return null;

  return (
    <div
      style={{
        background: "var(--panel)",
        border: "1px solid var(--border)",
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
      }}
    >
      {entries.map(([pillar, value]) => (
        <div
          key={pillar}
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "4px 0",
            fontSize: 12,
          }}
        >
          <span style={{ color: "var(--muted)", textTransform: "capitalize" }}>
            {pillar.replace("_", " ")}
          </span>
          <span>{value.toFixed(0)}</span>
        </div>
      ))}
    </div>
  );
}

function TopRecommendations({
  recs,
  loading,
}: {
  recs: Recommendation[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <p style={{ color: "var(--muted)", fontSize: 11 }}>
        Recommendations appear when the analysis completes.
      </p>
    );
  }
  if (recs.length === 0) {
    return (
      <p style={{ color: "var(--muted)", fontSize: 11 }}>
        No recommendations — nice work.
      </p>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {recs.map((rec) => (
        <div
          key={rec.id}
          style={{
            background: "var(--panel)",
            border: "1px solid var(--border)",
            borderRadius: 6,
            padding: 10,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>{rec.title}</span>
            <span
              style={{
                fontSize: 10,
                color: priorityColor(rec.priority),
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                whiteSpace: "nowrap",
              }}
            >
              {rec.priority}
            </span>
          </div>
          <p style={{ color: "var(--muted)", fontSize: 11, margin: "4px 0 0", lineHeight: 1.4 }}>
            {rec.action}
          </p>
        </div>
      ))}
    </div>
  );
}

function priorityColor(p: Recommendation["priority"]): string {
  if (p === "critical" || p === "high") return "var(--bad)";
  if (p === "medium") return "var(--warn)";
  return "var(--muted)";
}
