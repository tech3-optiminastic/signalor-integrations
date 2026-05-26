#!/usr/bin/env node
/**
 * @signalor/cli — entry point.
 *
 * Subcommands today: `init`. Anything else prints help.
 *
 * Argv parsing is hand-rolled because the surface is tiny and pulling in
 * commander/yargs costs ~80kb for what's effectively a single switch.
 */
import { runInit } from "./commands/init";

const HELP = `signalor — CLI for the Signalor Next.js SDK

Usage:
  signalor init       Bootstrap @signalor/nextjs in this app
  signalor --help     Show this message

Run inside your Next.js project's root directory.
`;

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const cmd = argv[0];

  if (!cmd || cmd === "--help" || cmd === "-h") {
    process.stdout.write(HELP);
    process.exit(cmd ? 0 : 1);
  }

  if (cmd === "--version" || cmd === "-v") {
    // Read from package.json at runtime so we don't have to keep a literal
    // in sync. Falls back to "dev" when bundled without metadata.
    process.stdout.write(`${process.env.npm_package_version ?? "dev"}\n`);
    return;
  }

  if (cmd === "init") {
    await runInit();
    return;
  }

  process.stderr.write(`Unknown command: ${cmd}\n\n${HELP}`);
  process.exit(1);
}

main().catch((err) => {
  process.stderr.write(`\n${(err as Error).stack ?? (err as Error).message}\n`);
  process.exit(1);
});
