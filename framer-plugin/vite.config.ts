import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import mkcert from "vite-plugin-mkcert";
import framer from "vite-plugin-framer";

// Mirrors `npm create framer-plugin` defaults. mkcert is required because
// Framer loads plugins over HTTPS — even in dev — and the iframe origin
// must present a valid certificate. vite-plugin-framer wires the dev URL
// into Framer's "Open from URL" flow.
export default defineConfig({
  plugins: [react(), mkcert(), framer()],
});
