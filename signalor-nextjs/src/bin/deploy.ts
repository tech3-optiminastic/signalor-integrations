#!/usr/bin/env node
/**
 * signalor-deploy — postbuild script that notifies Signalor a new deploy
 * has happened and triggers a fresh GEO analysis.
 *
 * Wire it into your Next.js app's package.json:
 *
 *   "scripts": {
 *     "postbuild": "signalor-deploy"
 *   }
 *
 * Detects the deploy context (Vercel, Netlify, self-hosted) from env vars
 * and reports it to Signalor along with the commit SHA + build URL.
 */
import { publicApi, SignalorApiError } from "../client";
import { assertConfig, resolveConfig } from "../config";

interface DeployContext {
  url: string;
  commit_sha: string;
  environment: "production" | "preview" | "development";
  host: string;
  build_metadata: Record<string, unknown>;
}

function detectContext(): DeployContext {
  // Vercel
  if (process.env.VERCEL) {
    const env = (process.env.VERCEL_ENV ?? "development") as DeployContext["environment"];
    return {
      url: process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "",
      commit_sha: process.env.VERCEL_GIT_COMMIT_SHA ?? "",
      environment: env,
      host: "vercel",
      build_metadata: {
        region: process.env.VERCEL_REGION ?? "",
        commit_message: process.env.VERCEL_GIT_COMMIT_MESSAGE ?? "",
        branch: process.env.VERCEL_GIT_COMMIT_REF ?? "",
      },
    };
  }
  // Netlify
  if (process.env.NETLIFY) {
    const isProd = process.env.CONTEXT === "production";
    return {
      url: process.env.URL ?? process.env.DEPLOY_URL ?? "",
      commit_sha: process.env.COMMIT_REF ?? "",
      environment: isProd ? "production" : "preview",
      host: "netlify",
      build_metadata: {
        context: process.env.CONTEXT ?? "",
        branch: process.env.BRANCH ?? "",
      },
    };
  }
  // Self-hosted / generic — read whatever env the user provided, fall back
  // to git if available is not done here to keep the CLI Node-only deps zero.
  return {
    url: process.env.SIGNALOR_DEPLOY_URL ?? "",
    commit_sha: process.env.SIGNALOR_DEPLOY_COMMIT ?? "",
    environment: (process.env.SIGNALOR_DEPLOY_ENV ?? "production") as DeployContext["environment"],
    host: process.env.SIGNALOR_DEPLOY_HOST ?? "self-hosted",
    build_metadata: {},
  };
}

async function main(): Promise<void> {
  const config = resolveConfig();
  try {
    assertConfig(config, "signalor-deploy");
  } catch (err) {
    console.warn(`[@signalor/nextjs] ${(err as Error).message}`);
    // Exit 0 — failing the user's postbuild over a missing key is hostile;
    // they'll see the warning and configure on next deploy.
    process.exit(0);
  }

  const context = detectContext();
  if (!context.url) {
    console.warn(
      "[@signalor/nextjs] No deploy URL detected. Set SIGNALOR_DEPLOY_URL or run inside Vercel/Netlify.",
    );
    process.exit(0);
  }

  try {
    const result = await publicApi<{
      id: number;
      status: string;
      analysis_slug: string | null;
      status_url: string | null;
    }>(config, "/nextjs/deploy/", { method: "POST", body: context });

    const target = result.status_url ? `${config.apiBase}${result.status_url}` : "(no analysis triggered)";
    console.log(
      `[@signalor/nextjs] Reported deploy ${context.commit_sha.slice(0, 8) || "no-commit"} ` +
        `(${context.environment}) → ${target}`,
    );
  } catch (err) {
    if (err instanceof SignalorApiError) {
      console.warn(`[@signalor/nextjs] Deploy report failed: ${err.message} ${err.detail}`);
    } else {
      console.warn(`[@signalor/nextjs] Deploy report failed: ${(err as Error).message}`);
    }
    // Same philosophy as the missing-key path — never fail the user's build.
    process.exit(0);
  }
}

main();
