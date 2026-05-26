/**
 * Runtime config for @signalor/nextjs.
 *
 * Reads from env vars. Devs can override per-call by passing options to
 * the individual primitives (middleware, schema, etc.) but the env-var
 * path is the one-line install we want most users to hit.
 *
 *   SIGNALOR_API_KEY   required for every server-side primitive
 *   SIGNALOR_API_BASE  optional, defaults to https://api.signalor.ai
 *   SIGNALOR_APP_BASE  optional, defaults to https://signalor.ai
 */

export interface SignalorConfig {
  apiKey: string;
  apiBase: string;
  appBase: string;
}

const DEFAULT_API_BASE = "https://api.signalor.ai";
const DEFAULT_APP_BASE = "https://signalor.ai";

export function resolveConfig(overrides: Partial<SignalorConfig> = {}): SignalorConfig {
  const apiKey = overrides.apiKey ?? process.env.SIGNALOR_API_KEY ?? "";
  const apiBase = (overrides.apiBase ?? process.env.SIGNALOR_API_BASE ?? DEFAULT_API_BASE).replace(
    /\/+$/,
    "",
  );
  const appBase = (overrides.appBase ?? process.env.SIGNALOR_APP_BASE ?? DEFAULT_APP_BASE).replace(
    /\/+$/,
    "",
  );
  return { apiKey, apiBase, appBase };
}

export function assertConfig(config: SignalorConfig, calledFrom: string): void {
  if (!config.apiKey) {
    throw new Error(
      `[@signalor/nextjs] Missing SIGNALOR_API_KEY (needed by ${calledFrom}). ` +
        `Mint a key at https://signalor.ai/dashboard → Settings → Developers.`,
    );
  }
}
