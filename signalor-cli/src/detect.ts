/**
 * Project introspection. Cheap, no network calls.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type PackageManager = "pnpm" | "yarn" | "npm" | "bun";

export interface PackageJson {
  name?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

export interface ProjectInfo {
  cwd: string;
  pkg: PackageJson;
  pkgPath: string;
  packageManager: PackageManager;
  hasNext: boolean;
  /** True when src/app or app dir exists (Next.js App Router). */
  appDir: string | null;
  hasMiddleware: boolean;
  hasLlmsTxtRoute: boolean;
  hasSitemap: boolean;
}

export function detectProject(cwd: string): ProjectInfo {
  const pkgPath = join(cwd, "package.json");
  if (!existsSync(pkgPath)) {
    throw new ProjectDetectError(
      "No package.json in the current directory. Run this inside your Next.js app's root.",
    );
  }
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as PackageJson;
  const hasNext = Boolean(pkg.dependencies?.next || pkg.devDependencies?.next);
  if (!hasNext) {
    throw new ProjectDetectError(
      "This doesn't look like a Next.js app (no `next` in dependencies). " +
        "@signalor/nextjs is Next.js-specific — bail out and try `pnpm create next-app` first.",
    );
  }

  // Prefer src/app over app — most modern templates use src/.
  const appDir = ["src/app", "app"].map((p) => join(cwd, p)).find((p) => existsSync(p)) ?? null;

  return {
    cwd,
    pkg,
    pkgPath,
    packageManager: detectPackageManager(cwd),
    hasNext,
    appDir,
    hasMiddleware: ["middleware.ts", "src/middleware.ts", "middleware.js"].some((p) =>
      existsSync(join(cwd, p)),
    ),
    hasLlmsTxtRoute: appDir
      ? existsSync(join(appDir, "llms.txt", "route.ts")) ||
        existsSync(join(appDir, "llms.txt", "route.js"))
      : false,
    hasSitemap: appDir
      ? existsSync(join(appDir, "sitemap.ts")) || existsSync(join(appDir, "sitemap.js"))
      : false,
  };
}

function detectPackageManager(cwd: string): PackageManager {
  // Lockfile presence wins over user-agent. Multiple lockfiles → pick the
  // most recently mtimed one would be ideal, but in practice one is
  // canonical; check pnpm first since that's the project's standard.
  if (existsSync(join(cwd, "pnpm-lock.yaml"))) return "pnpm";
  if (existsSync(join(cwd, "bun.lockb")) || existsSync(join(cwd, "bun.lock"))) return "bun";
  if (existsSync(join(cwd, "yarn.lock"))) return "yarn";
  if (existsSync(join(cwd, "package-lock.json"))) return "npm";

  // Fall back to whatever invoked us via npm_config_user_agent
  // (set by every modern PM when they exec a script).
  const ua = process.env.npm_config_user_agent ?? "";
  if (ua.startsWith("pnpm")) return "pnpm";
  if (ua.startsWith("yarn")) return "yarn";
  if (ua.startsWith("bun")) return "bun";
  return "npm";
}

export class ProjectDetectError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectDetectError";
  }
}
