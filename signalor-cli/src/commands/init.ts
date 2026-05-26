/**
 * `signalor init` — bootstrap @signalor/nextjs in an existing Next.js app.
 *
 * Flow:
 *   1. Detect project (fail fast if no Next.js / no package.json).
 *   2. Ask for API key (optional — skippable, user wires later).
 *   3. Install @signalor/nextjs via the project's package manager.
 *   4. Write middleware.ts, app/llms.txt/route.ts, app/sitemap.ts (skip existing).
 *   5. Patch package.json scripts.postbuild.
 *   6. Write SIGNALOR_API_KEY to .env.local if provided.
 *   7. Print summary.
 */
import * as p from "@clack/prompts";

import { detectProject, ProjectDetectError } from "../detect";
import {
  patchPostbuild,
  writeEnvKey,
  writeLlmsTxtRoute,
  writeMiddleware,
  writeSitemap,
  type FileReport,
} from "../files";
import { installSignalorNextjs } from "../install";

const SIGNALOR_KEYS_URL = "https://signalor.ai/dashboard";

export async function runInit(cwd: string = process.cwd()): Promise<void> {
  p.intro("Signalor for Next.js");

  let info;
  try {
    info = detectProject(cwd);
  } catch (err) {
    if (err instanceof ProjectDetectError) {
      p.cancel(err.message);
      process.exit(1);
    }
    throw err;
  }

  p.log.info(
    `Detected ${info.packageManager} • ${info.appDir ? `App Router at ${info.appDir.replace(cwd + "/", "")}` : "no app directory"}`,
  );

  // Pre-flight warnings for files we won't overwrite. Better to surface
  // these up front than after a partial install.
  const warnings: string[] = [];
  if (info.hasMiddleware) warnings.push("middleware.ts already exists — we'll skip it");
  if (info.hasLlmsTxtRoute) warnings.push("app/llms.txt/route.ts already exists — we'll skip it");
  if (info.hasSitemap) warnings.push("app/sitemap.ts already exists — we'll skip it");
  if (warnings.length) {
    p.note(warnings.join("\n"), "Existing files");
  }

  // Optional key. If we asked them to "mint and paste", that's the friendliest
  // first-time DX without building a browser callback flow.
  const apiKey = await p.text({
    message: "Paste your Signalor API key (or press Enter to skip)",
    placeholder: "sk_live_…",
    initialValue: process.env.SIGNALOR_API_KEY ?? "",
    validate: (value) => {
      if (!value) return; // skip allowed
      if (!value.startsWith("sk_")) return "Signalor keys start with sk_live_ or sk_test_";
    },
  });
  if (p.isCancel(apiKey)) {
    p.cancel("Aborted.");
    process.exit(0);
  }
  if (!apiKey) {
    p.log.message(`No key now — mint one at ${SIGNALOR_KEYS_URL} when you're ready.`);
  }

  // Confirm before mutating the project. The user's seen the detected paths;
  // last chance to back out.
  const proceed = await p.confirm({
    message: "Install @signalor/nextjs and scaffold the integration?",
  });
  if (p.isCancel(proceed) || !proceed) {
    p.cancel("Aborted.");
    process.exit(0);
  }

  // 1. npm install
  const installSpinner = p.spinner();
  installSpinner.start(`Installing @signalor/nextjs with ${info.packageManager}`);
  try {
    // execa's stdio:inherit means the spinner gets clobbered by package
    // manager output — stop it before delegating so the user sees a clean
    // install log instead of half-rendered braille spinner frames.
    installSpinner.stop("Installing @signalor/nextjs…");
    await installSignalorNextjs(info.packageManager, info.cwd);
  } catch (err) {
    p.cancel(`Install failed: ${(err as Error).message}`);
    process.exit(1);
  }

  // 2-5. File scaffolding. Each helper returns a report so the summary
  // can just iterate them — no per-step logging here.
  const reports: FileReport[] = [
    writeMiddleware(info),
    writeLlmsTxtRoute(info),
    writeSitemap(info),
    patchPostbuild(info),
  ];
  if (apiKey) reports.push(writeEnvKey(info, apiKey));

  const summary = reports
    .map((r) => {
      const relPath = r.path.replace(`${cwd}/`, "").replace(/\\/g, "/");
      const icon = r.action === "wrote" ? "✓" : r.action === "exists" ? "·" : "↷";
      const note = r.reason ? `  — ${r.reason}` : "";
      return `${icon} ${relPath}${note}`;
    })
    .join("\n");
  p.note(summary, "Files");

  const nextSteps: string[] = [];
  if (!info.hasMiddleware) {
    nextSteps.push("• Middleware enabled. AI crawlers (GPTBot, ClaudeBot, etc.) will be tagged.");
  } else {
    nextSteps.push(
      "• Existing middleware.ts left in place. Add this re-export when ready:\n" +
        '    export { signalorMiddleware as default } from "@signalor/nextjs/middleware";',
    );
  }
  nextSteps.push(
    "• <SignalorSchema/> is not wired into your layout yet. Add this to <head> of app/layout.tsx:",
    '    import { SignalorSchema } from "@signalor/nextjs";',
    "    <head><SignalorSchema /></head>",
  );
  if (!apiKey) {
    nextSteps.push(
      `• Mint an API key at ${SIGNALOR_KEYS_URL}, then add SIGNALOR_API_KEY to .env.local.`,
    );
  }
  nextSteps.push("• Run `pnpm build` (or your PM's equivalent) — the postbuild hook will report your first deploy.");
  p.note(nextSteps.join("\n"), "What's next");

  p.outro("Done. Welcome to Signalor.");
}
