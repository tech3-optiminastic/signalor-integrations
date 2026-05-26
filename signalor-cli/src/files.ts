/**
 * File scaffolding helpers. Each operation reports back what it did so the
 * CLI can print a summary at the end without re-walking the filesystem.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import type { PackageJson, ProjectInfo } from "./detect";

export type FileAction = "wrote" | "skipped" | "exists";

export interface FileReport {
  path: string;
  action: FileAction;
  reason?: string;
}

const MIDDLEWARE_TS = `export { signalorMiddleware as default } from "@signalor/nextjs/middleware";

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
`;

const LLMS_TXT_ROUTE = `export { GET } from "@signalor/nextjs/llms-txt";
`;

const SITEMAP_TS = `export { default } from "@signalor/nextjs/sitemap";
`;

function writeIfMissing(absPath: string, contents: string): FileReport {
  // We never overwrite — the user's existing version may be doing something
  // intentional. Caller decides what to do with the "exists" report.
  try {
    readFileSync(absPath, "utf8");
    return { path: absPath, action: "exists" };
  } catch {
    mkdirSync(dirname(absPath), { recursive: true });
    writeFileSync(absPath, contents, "utf8");
    return { path: absPath, action: "wrote" };
  }
}

export function writeMiddleware(info: ProjectInfo): FileReport {
  // Honor the project's existing src/ vs root convention. If neither exists,
  // default to src/middleware.ts when src/app exists (matches Next's defaults).
  const useSrc = info.appDir === join(info.cwd, "src/app");
  const target = useSrc ? "src/middleware.ts" : "middleware.ts";
  return writeIfMissing(join(info.cwd, target), MIDDLEWARE_TS);
}

export function writeLlmsTxtRoute(info: ProjectInfo): FileReport {
  if (!info.appDir) {
    return {
      path: "app/llms.txt/route.ts",
      action: "skipped",
      reason: "no app directory detected (App Router required)",
    };
  }
  return writeIfMissing(join(info.appDir, "llms.txt", "route.ts"), LLMS_TXT_ROUTE);
}

export function writeSitemap(info: ProjectInfo): FileReport {
  if (!info.appDir) {
    return {
      path: "app/sitemap.ts",
      action: "skipped",
      reason: "no app directory detected (App Router required)",
    };
  }
  return writeIfMissing(join(info.appDir, "sitemap.ts"), SITEMAP_TS);
}

/**
 * Patch package.json's scripts.postbuild to invoke signalor-deploy.
 *
 * Safe variants:
 *   - no existing postbuild → add ``"postbuild": "signalor-deploy"``
 *   - existing postbuild already mentions signalor-deploy → leave alone
 *   - existing postbuild contains other commands → chain with ``&& signalor-deploy``
 */
export function patchPostbuild(info: ProjectInfo): FileReport {
  const pkg = info.pkg;
  const scripts = (pkg.scripts ?? {}) as Record<string, string>;
  const current = scripts.postbuild?.trim() ?? "";

  let next: string;
  if (!current) {
    next = "signalor-deploy";
  } else if (current.includes("signalor-deploy")) {
    return { path: info.pkgPath, action: "exists", reason: "postbuild already runs signalor-deploy" };
  } else {
    next = `${current} && signalor-deploy`;
  }

  const newPkg: PackageJson = { ...pkg, scripts: { ...scripts, postbuild: next } };
  // Write with the same indentation Node uses by default — 2 spaces — and a
  // trailing newline so the file matches what most formatters produce.
  writeFileSync(info.pkgPath, `${JSON.stringify(newPkg, null, 2)}\n`, "utf8");
  return { path: info.pkgPath, action: "wrote" };
}

/**
 * Patch .env.local with SIGNALOR_API_KEY if absent. Honors any pre-existing
 * value — only appends when the key isn't there yet.
 */
export function writeEnvKey(info: ProjectInfo, apiKey: string): FileReport {
  const target = join(info.cwd, ".env.local");
  let existing = "";
  try {
    existing = readFileSync(target, "utf8");
  } catch {
    /* no env file yet — fine */
  }
  if (/^SIGNALOR_API_KEY=/m.test(existing)) {
    return {
      path: target,
      action: "exists",
      reason: "SIGNALOR_API_KEY already set — leaving it",
    };
  }
  const separator = existing.length === 0 || existing.endsWith("\n") ? "" : "\n";
  writeFileSync(target, `${existing}${separator}SIGNALOR_API_KEY=${apiKey}\n`, "utf8");
  return { path: target, action: "wrote" };
}
