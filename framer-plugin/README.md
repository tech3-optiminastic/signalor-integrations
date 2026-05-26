# Signalor for Framer

A Framer Plugin that brings Signalor's GEO analyzer into the Framer canvas.
Designers paste their Signalor API key once, then run an analysis on their
published Framer site and see the score + top recommendations without
leaving the editor.

## Why this is simpler than the Webflow App

The Framer plugin has **no separate backend** — it calls Signalor's public
API directly with a Bearer key the user provides. No OAuth, no `data-client/`
proxy, no session cookies.

That trade-off keeps scope tight for v1. If we ever need OAuth (e.g. for
auto-discovery of the user's Framer site URL), we can add a small backend
later without changing the UI.

## Quick start

```bash
cd framer-plugin
pnpm install
pnpm dev
```

In Framer:

1. Open a project.
2. Plugins → Manage → **Open from URL** → paste the local dev URL printed
   by `pnpm dev` (something like `http://localhost:<port>`).
3. The Signalor panel opens in the top right.
4. Paste your Signalor API key (create one at
   [signalor.ai → Developers](https://signalor.ai)).
5. Paste your published site URL (e.g. `https://yoursite.framer.website`).
6. Click **Run GEO analysis**.

## Project layout

```
framer-plugin/
├── framer.json          Plugin manifest (id, name, modes, icon)
├── package.json         Vite + React + framer-plugin SDK
├── vite.config.ts       Uses vite-plugin-framer for dev proxy
├── public/icon.svg
└── src/
    ├── main.tsx         framer.showUI() + React root
    ├── App.tsx          Three-phase UI: setup → idle → result
    ├── api.ts           Signalor public API client (Bearer key)
    ├── settings.ts      framer.setPluginData wrapper (localStorage fallback)
    └── styles.css       Dark theme matching the rest of Signalor's tools
```

## Why API key auth over OAuth

Framer plugins run inside an iframe on `framer.com` — there's no plugin
"backend" by default. Adding OAuth would require:
- A separate hosted service (like `webflow-app/data-client/`).
- A popup window dance to exchange tokens.

For v1 the simpler path is: the user creates a Signalor API key from their
dashboard once and pastes it into the plugin. The key is persisted via
`framer.setPluginData()`, so it survives reloads and is scoped to this
plugin install only.

## Publishing to the Framer Marketplace

```bash
pnpm pack             # produces framer-plugin.zip
```

Then submit through Framer's developer portal. Marketplace listing must
include screenshots, description, and a privacy policy URL (we link to
`signalor.ai/policy`).

## v2 roadmap

- Auto-detect the published site URL via Framer's project SDK (replacing
  the manual URL field).
- Push delivery via Server-Sent Events from a small backend, so the panel
  updates the instant `analysis.completed` fires instead of polling.
- Inline schema/snippet recommendations the user can click-to-copy.
