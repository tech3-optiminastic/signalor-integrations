import { defineConfig } from "tsup";

// Five entry points, each becomes a separate file under dist/ so subpath
// imports (`@signalor/nextjs/middleware`) tree-shake cleanly. The shebang
// for the deploy CLI lives at the top of src/bin/deploy.ts — tsup
// preserves it. Adding it via `banner` would prepend it to every ESM
// file, which works for Node but confuses some bundlers.
export default defineConfig({
  entry: {
    index: "src/index.ts",
    middleware: "src/middleware.ts",
    "llms-txt": "src/llms-txt.ts",
    sitemap: "src/sitemap.ts",
    "bin/deploy": "src/bin/deploy.ts",
  },
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: false,
  target: "es2022",
  external: ["next", "react", "react/jsx-runtime", "react-dom"],
});
