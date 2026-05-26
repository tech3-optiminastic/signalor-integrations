import Link from "next/link";

/**
 * Landing page hit during local dev or after install. In production the user
 * typically never sees this — they land inside the Webflow Designer with our
 * extension panel open instead.
 */
export default function HomePage() {
  return (
    <main
      style={{
        fontFamily: "system-ui, -apple-system, sans-serif",
        maxWidth: 480,
        margin: "120px auto",
        padding: "0 24px",
        color: "#171717",
      }}
    >
      <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 12 }}>
        Signalor for Webflow
      </h1>
      <p style={{ fontSize: 14, color: "#666", lineHeight: 1.6, marginBottom: 32 }}>
        Connect your Webflow workspace to see your site&rsquo;s GEO score and
        recommendations alongside the canvas.
      </p>
      <Link
        href="/api/auth/webflow"
        style={{
          display: "inline-block",
          background: "#171717",
          color: "white",
          padding: "10px 18px",
          borderRadius: 6,
          fontSize: 13,
          fontWeight: 600,
          textDecoration: "none",
        }}
      >
        Install on Webflow
      </Link>
    </main>
  );
}
