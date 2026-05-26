/**
 * Sitemap builder for Next.js app router.
 *
 * Two ways to use this:
 *
 *   // 1. Re-export as-is — Signalor builds a sitemap from the routes
 *   //    you pass via SIGNALOR_SITEMAP_ROUTES (comma-separated paths).
 *   // app/sitemap.ts
 *   export { default } from "@signalor/nextjs/sitemap";
 *
 *   // 2. Wrap with your own route discovery (e.g. from a CMS).
 *   // app/sitemap.ts
 *   import { signalorSitemap } from "@signalor/nextjs/sitemap";
 *   export default async function sitemap() {
 *     return signalorSitemap({ routes: await loadRoutesFromCms() });
 *   }
 */
import type { MetadataRoute } from "next";

import { publicApi } from "./client";
import { resolveConfig, type SignalorConfig } from "./config";

interface RegisterResponse {
  organization: { url: string };
  sitemap_overrides: { exclude_paths: string[] };
}

export interface SitemapOptions {
  /**
   * Absolute or root-relative routes to include. Defaults to whatever's
   * in SIGNALOR_SITEMAP_ROUTES env var (comma-separated, e.g. "/,/pricing,/blog").
   */
  routes?: string[];
  /**
   * Base origin to prefix root-relative paths with. Defaults to your
   * org's primary URL fetched from Signalor.
   */
  baseUrl?: string;
  config?: Partial<SignalorConfig>;
}

function parseEnvRoutes(): string[] {
  const raw = process.env.SIGNALOR_SITEMAP_ROUTES ?? "/";
  return raw
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean);
}

export async function signalorSitemap(options: SitemapOptions = {}): Promise<MetadataRoute.Sitemap> {
  const config = resolveConfig(options.config);
  const routes = options.routes ?? parseEnvRoutes();

  let baseUrl = options.baseUrl ?? "";
  let exclude: Set<string> = new Set();

  if (config.apiKey) {
    try {
      const data = await publicApi<RegisterResponse>(config, "/nextjs/register/", {
        method: "POST",
        body: {},
      });
      if (!baseUrl) baseUrl = data.organization.url ?? "";
      exclude = new Set(data.sitemap_overrides.exclude_paths ?? []);
    } catch {
      // Fall back to whatever the caller gave us; sitemap is content, not control.
    }
  }

  const origin = (baseUrl || "").replace(/\/+$/, "");
  const now = new Date();

  return routes
    .filter((path) => !exclude.has(path))
    .map<MetadataRoute.Sitemap[number]>((path) => ({
      url: path.startsWith("http") ? path : `${origin}${path.startsWith("/") ? path : `/${path}`}`,
      lastModified: now,
    }));
}

// Default export so `export { default } from ...` works without wrapping.
export default signalorSitemap;
