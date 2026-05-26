# Signalor for Webflow

A Webflow Hybrid App that brings the Signalor GEO analyzer into the Webflow
Designer. Site owners install the app, connect their Webflow workspace, and
see their site's GEO score + recommendations alongside the canvas.

## Architecture

```
webflow-app/
├── data-client/         # Next.js 16 backend — OAuth + Signalor proxy
│   ├── app/api/
│   │   ├── auth/webflow/        # OAuth start + callback
│   │   ├── analysis/            # Score + recommendations (proxied to Signalor)
│   │   └── webhooks/            # Inbound webhooks from Webflow + Signalor
│   └── lib/                     # signalor.ts, webflow.ts, sessions.ts
├── designer-extension/  # Vite + React app shown inside Webflow Designer
│   └── src/
├── webflow.json         # App manifest (scopes, extension URL, redirect URIs)
└── package.json         # Monorepo root with workspaces
```

Both pieces talk to the **Signalor backend** (`ranking-be`) through the
public API (`/api/v1/public/`). An API key is minted per Webflow install
and stored encrypted in the `Integration` model (`provider=webflow`).

## Quick start

```bash
cd webflow-app
pnpm install                          # installs both workspaces
cp data-client/.env.example data-client/.env.local
# fill in WEBFLOW_CLIENT_ID, WEBFLOW_CLIENT_SECRET, SIGNALOR_API_BASE, etc.

pnpm dev                              # runs data-client (3001) + extension (1337)
```

Then in your Webflow Workspace settings:

1. **Apps & Integrations** → **Develop** → **Create new app**
2. App type: **Hybrid App**
3. Redirect URI: `http://localhost:3001/api/auth/webflow/callback`
4. Designer Extension URL: `http://localhost:1337`
5. OAuth scopes (must match `webflow.json`):
   - `authorized_user:read`
   - `sites:read`, `sites:write`
   - `custom_code:read`, `custom_code:write`
6. Copy the client ID/secret into `data-client/.env.local`

## OAuth flow

1. User clicks **Install** in the Webflow App Marketplace (or visits
   `/api/auth/webflow` in dev).
2. Webflow redirects to our `/api/auth/webflow/callback` with `?code=...`.
3. We exchange the code for an access token, fetch the user's sites, and
   POST to Signalor `/api/keys/` to mint a per-install API key.
4. The Webflow access token + the Signalor key are stored in the Signalor
   `Integration` row (`provider=webflow`, encrypted via Fernet).
5. User is redirected back into the Webflow Designer where the Designer
   Extension renders the score panel.

## Designer Extension

The extension lives inside an iframe in the Webflow Designer canvas. It
uses the Webflow Designer SDK to learn which site is open, then calls
`data-client` for the current GEO score + top recommendations.

Live updates: when an analysis completes, Signalor fires the
`analysis.completed` webhook to `/api/webhooks/signalor` — the extension
polls every 5s for now; in v2 we'll push via Server-Sent Events.

## Deploy

- **data-client**: deploy to Vercel as a normal Next.js app. Set the prod
  redirect URI to `https://webflow.signalor.ai/api/auth/webflow/callback`
  and re-register it in the Webflow App settings.
- **designer-extension**: `pnpm --filter designer-extension build` produces
  a static bundle; serve from `https://webflow.signalor.ai/designer/` or a
  separate static host. Update the **Designer Extension URL** in the
  Webflow App settings to match.

## Limits / TODO

- Token refresh: Webflow access tokens are long-lived but should be
  refreshed on 401. Not implemented in v1.
- Webhook signature verification on inbound Webflow webhooks
  (`site_publish`) — currently trust-on-first-use, must be HMAC-verified
  before prod.
- Multi-workspace: an installer with multiple Webflow workspaces currently
  picks one site; UI for switching is a follow-up.
