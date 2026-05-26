# Signalor Integrations

Monorepo for first-party Signalor integrations across major web platforms.

## Packages

| Package | Path | Description |
|---|---|---|
| `@signalor/nextjs` | [`signalor-nextjs/`](./signalor-nextjs) | Next.js SDK — middleware, schema injection, `llms.txt` route, sitemap, postbuild deploy hook. |
| `@signalor/cli` | [`signalor-cli/`](./signalor-cli) | Scaffold tool. `npx @signalor/cli init` wires the SDK into a Next.js project. |
| `webflow-app` | [`webflow-app/`](./webflow-app) | Webflow Hybrid App. Next.js data-client (OAuth) + Vite/React designer extension. |
| `framer-plugin` | [`framer-plugin/`](./framer-plugin) | Framer Plugin — install confirmation that links back to the Signalor dashboard. |

## Local development

```bash
pnpm install                  # install everything
pnpm build                    # build npm packages (@signalor/nextjs, @signalor/cli)
pnpm dev:webflow:designer     # Vite dev server for the Webflow designer extension
pnpm dev:webflow:data         # Next.js dev for the Webflow OAuth backend
pnpm dev:framer               # Vite dev server (https) for the Framer plugin
```

## Conventions

- **Package manager:** pnpm workspaces.
- **Node:** ≥ 18.18.
- **Builds:** `tsup` for npm packages; native Vite/Next.js builds for the plugin/app shells.
- **Releases:** npm packages publish independently from `signalor-nextjs/` and `signalor-cli/`. Plugin/app are deployed via their platform stores.

## Backend pairing

These packages talk to the Signalor Public API (`/api/v1/public/*`, Bearer-token auth) hosted in the `ranking-be` Django project. Webhooks are HMAC-signed with `X-Signalor-Signature`.
