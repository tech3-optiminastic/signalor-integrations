/**
 * <SignalorSchema/> — auto-injects JSON-LD from the org's profile.
 *
 * This is an async React Server Component. On render it calls the
 * Signalor `/register` endpoint (cached for a day per ISR) to fetch the
 * org's schema defaults, then emits a single <script type="application/ld+json">.
 *
 * Devs can pass `additional` props to merge per-page schema (Product, FAQ, etc.)
 * without losing the org-level defaults.
 */
import { publicApi } from "./client";
import { assertConfig, resolveConfig, type SignalorConfig } from "./config";

interface RegisterResponse {
  organization: { id: number; name: string; url: string };
  schema_defaults: Record<string, Record<string, unknown>>;
  llms_txt_template: string;
  sitemap_overrides: { exclude_paths: string[] };
}

export interface SignalorSchemaProps {
  /**
   * Override the config picked up from env vars. Useful if you support
   * multi-tenant in one process and need to swap api keys per request.
   */
  config?: Partial<SignalorConfig>;
  /**
   * Extra schema objects merged into the @graph. Each must already be a
   * fully-formed schema.org object (must include @type).
   */
  additional?: Array<Record<string, unknown>>;
}

let cached: { at: number; data: RegisterResponse } | null = null;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

async function fetchRegister(config: SignalorConfig): Promise<RegisterResponse> {
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.data;
  const data = await publicApi<RegisterResponse>(config, "/nextjs/register/", { method: "POST", body: {} });
  cached = { at: Date.now(), data };
  return data;
}

export async function SignalorSchema(props: SignalorSchemaProps = {}) {
  const config = resolveConfig(props.config);
  assertConfig(config, "<SignalorSchema/>");

  let data: RegisterResponse;
  try {
    data = await fetchRegister(config);
  } catch {
    // Don't break the page render if Signalor is down — schema is a
    // nice-to-have, not load-bearing for user navigation.
    return null;
  }

  const graph: Array<Record<string, unknown>> = [
    ...Object.values(data.schema_defaults).map((node) => ({
      "@context": "https://schema.org",
      ...node,
    })),
    ...(props.additional ?? []).map((node) => ({
      "@context": "https://schema.org",
      ...node,
    })),
  ];

  if (graph.length === 0) return null;

  const payload =
    graph.length === 1
      ? graph[0]
      : { "@context": "https://schema.org", "@graph": graph.map(({ "@context": _ctx, ...rest }) => rest) };

  // dangerouslySetInnerHTML is the documented Next.js pattern for emitting
  // raw JSON-LD; React would otherwise escape the JSON braces and break
  // crawler parsing. We JSON-encode our own value so there's no injection
  // path from props.
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(payload) }}
    />
  );
}
