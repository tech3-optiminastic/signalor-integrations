/**
 * Run the user's package manager to install @signalor/nextjs.
 *
 * Streams stdout/stderr so the user sees real progress; we don't try to
 * pretty-print package manager output ourselves.
 */
import { execa } from "execa";

import type { PackageManager } from "./detect";

const INSTALL_ARGS: Record<PackageManager, string[]> = {
  pnpm: ["add"],
  yarn: ["add"],
  npm: ["install"],
  bun: ["add"],
};

export async function installSignalorNextjs(packageManager: PackageManager, cwd: string): Promise<void> {
  const args = [...INSTALL_ARGS[packageManager], "@signalor/nextjs"];
  await execa(packageManager, args, {
    cwd,
    stdio: "inherit",
  });
}
