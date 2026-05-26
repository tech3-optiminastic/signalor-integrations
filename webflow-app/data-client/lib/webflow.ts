/**
 * Minimal Webflow Data API client.
 *
 * We only need three things from Webflow:
 *   - exchange OAuth code → access token (oauth/access_token)
 *   - list the installer's sites (/sites)
 *   - subscribe to site_publish webhooks (/sites/{id}/webhooks)
 *
 * So we bypass the official SDK and call the REST API directly. Keeps the
 * data-client install small and the surface area easy to audit.
 */

import { env } from "./env";

const WEBFLOW_API = "https://api.webflow.com/v2";
const WEBFLOW_OAUTH_AUTHORIZE = "https://webflow.com/oauth/authorize";
const WEBFLOW_OAUTH_TOKEN = "https://api.webflow.com/oauth/access_token";

export const WEBFLOW_SCOPES = [
  "authorized_user:read",
  "sites:read",
  "sites:write",
  "custom_code:read",
  "custom_code:write",
] as const;

export function buildAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.webflowClientId(),
    response_type: "code",
    redirect_uri: env.webflowRedirectUri(),
    scope: WEBFLOW_SCOPES.join(" "),
    state,
  });
  return `${WEBFLOW_OAUTH_AUTHORIZE}?${params}`;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  scope?: string;
}

export async function exchangeCodeForToken(code: string): Promise<TokenResponse> {
  const body = new URLSearchParams({
    client_id: env.webflowClientId(),
    client_secret: env.webflowClientSecret(),
    code,
    grant_type: "authorization_code",
    redirect_uri: env.webflowRedirectUri(),
  });
  const resp = await fetch(WEBFLOW_OAUTH_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!resp.ok) {
    const detail = await resp.text();
    throw new Error(`Webflow token exchange failed (${resp.status}): ${detail}`);
  }
  return (await resp.json()) as TokenResponse;
}

export interface WebflowSite {
  id: string;
  workspaceId: string;
  displayName: string;
  shortName: string;
  customDomains?: { url: string }[];
  previewUrl?: string;
  lastPublished?: string;
}

export async function listSites(accessToken: string): Promise<WebflowSite[]> {
  const resp = await fetch(`${WEBFLOW_API}/sites`, {
    headers: { Authorization: `Bearer ${accessToken}`, accept: "application/json" },
  });
  if (!resp.ok) {
    throw new Error(`Webflow GET /sites failed (${resp.status}): ${await resp.text()}`);
  }
  const data = (await resp.json()) as { sites: WebflowSite[] };
  return data.sites;
}

/**
 * Returns the best public URL we can analyze: a custom domain if connected,
 * otherwise the *.webflow.io preview URL. Webflow puts the canonical domain
 * first in `customDomains`, so we trust that order.
 */
export function bestSiteUrl(site: WebflowSite): string {
  const custom = site.customDomains?.[0]?.url;
  if (custom) return custom.startsWith("http") ? custom : `https://${custom}`;
  if (site.previewUrl) return site.previewUrl;
  return `https://${site.shortName}.webflow.io`;
}

export async function subscribeSitePublishedWebhook(
  accessToken: string,
  siteId: string,
  webhookUrl: string,
): Promise<void> {
  const resp = await fetch(`${WEBFLOW_API}/sites/${siteId}/webhooks`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      triggerType: "site_publish",
      url: webhookUrl,
    }),
  });
  if (!resp.ok && resp.status !== 409) {
    // 409 = webhook already registered (re-install case). Anything else is fatal.
    throw new Error(
      `Webflow webhook subscribe failed (${resp.status}): ${await resp.text()}`,
    );
  }
}
