import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 1337,
    // The extension is iframed by webflow.com — allow it.
    headers: {
      "Content-Security-Policy": "frame-ancestors https://webflow.com https://*.webflow.com",
    },
  },
  build: {
    outDir: "dist",
    sourcemap: true,
  },
});
