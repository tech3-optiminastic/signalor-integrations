/**
 * Signalor Framer plugin — install confirmation only.
 *
 * The plugin's only job is to confirm it's installed. The actual GEO
 * analysis runs in Signalor's web app (signalor.ai) against the user's
 * published Framer site URL — the plugin doesn't fetch scores, doesn't
 * hold an API key, doesn't talk to the Signalor backend at all.
 *
 * This keeps the plugin tiny, avoids CORS/auth complexity, and lets
 * Signalor's existing analysis pipeline do what it already does well.
 */
import { useEffect, useState } from "react";

const SIGNALOR_APP_BASE =
  (import.meta.env.VITE_SIGNALOR_APP_BASE as string | undefined) ?? "https://signalor.ai";

export function App() {
  const [siteName, setSiteName] = useState<string>("");

  // Best-effort: try to read the project's name from the Framer SDK so
  // the panel feels site-specific. If the SDK shape ever changes, fall
  // back silently — this is decoration, not load-bearing.
  useEffect(() => {
    (async () => {
      try {
        const w = window as unknown as {
          framer?: { getProjectInfo?: () => Promise<{ name?: string }> };
        };
        const info = await w.framer?.getProjectInfo?.();
        if (info?.name) setSiteName(info.name);
      } catch {
        /* ignore — name is cosmetic */
      }
    })();
  }, []);

  return (
    <main style={{ padding: 16, minHeight: "100vh", boxSizing: "border-box" }}>
      <h1 style={{ fontSize: 14, fontWeight: 600, margin: 0, marginBottom: 12 }}>
        Signalor GEO
      </h1>

      <div
        style={{
          background: "var(--panel)",
          border: "1px solid var(--border)",
          borderRadius: 8,
          padding: 16,
          marginBottom: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <span
            aria-hidden
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 18,
              height: 18,
              borderRadius: 999,
              background: "var(--good)",
              color: "#0a0a0a",
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            ✓
          </span>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>Connected to Signalor</p>
        </div>
        <p
          style={{
            margin: 0,
            color: "var(--muted)",
            fontSize: 11,
            lineHeight: 1.5,
          }}
        >
          {siteName ? (
            <>
              <code>{siteName}</code> is linked.{" "}
            </>
          ) : null}
          Your GEO analysis runs on signalor.ai. Re-publish your site any time and
          we&rsquo;ll re-score it.
        </p>
      </div>

      <a
        href={`${SIGNALOR_APP_BASE}/dashboard`}
        target="_blank"
        rel="noreferrer"
        style={{ textDecoration: "none" }}
      >
        <button className="primary" style={{ width: "100%" }}>
          Open Signalor dashboard
        </button>
      </a>
    </main>
  );
}
