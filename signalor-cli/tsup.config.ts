import { defineConfig } from "tsup";

// Single ESM file for the CLI; runtime deps stay external so cross-spawn
// (pulled in by execa) can use its CJS require() against Node built-ins
// — bundling it would force every require() through tsup's polyfill,
// which doesn't understand "child_process". npm/pnpm will resolve deps
// normally via the package's declared `dependencies`.
export default defineConfig({
  entry: { cli: "src/cli.ts" },
  format: ["esm"],
  dts: false,
  sourcemap: false,
  clean: true,
  target: "node20",
});
