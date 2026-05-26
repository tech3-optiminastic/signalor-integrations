/**
 * Run the user's package manager to install @signalor/nextjs.
 *
 * Streams stdout/stderr so the user sees real progress; we don't try to
 * pretty-print package manager output ourselves.
 *
 * For local smoke-testing before npm publish, set SIGNALOR_LOCAL_SDK_PATH
 * to a filesystem path containing the built SDK (with dist/). The CLI will
 * install via `file:<path>` instead of fetching from the registry.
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
  const localPath = process.env.SIGNALOR_LOCAL_SDK_PATH;
  const spec = localPath ? `file:${localPath}` : "@signalor/nextjs";
  const args = [...INSTALL_ARGS[packageManager], spec];
  await execa(packageManager, args, {
    cwd,
    stdio: "inherit",
  });
}
