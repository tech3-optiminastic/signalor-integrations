/**
 * Server-side env access with a single throw point for missing required vars.
 * Reading process.env directly elsewhere makes failures surface deep in a
 * route handler at request time, which is harder to debug.
 */

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

export const env = {
  webflowClientId: () => required("WEBFLOW_CLIENT_ID"),
  webflowClientSecret: () => required("WEBFLOW_CLIENT_SECRET"),
  webflowRedirectUri: () => required("WEBFLOW_REDIRECT_URI"),
  designerExtensionUri: () => required("DESIGNER_EXTENSION_URI"),
  signalorApiBase: () => required("SIGNALOR_API_BASE").replace(/\/$/, ""),
  signalorServiceEmail: () => required("SIGNALOR_SERVICE_EMAIL"),
  signalorWebhookSecret: () => required("SIGNALOR_WEBHOOK_SECRET"),
  sessionSecret: () => required("SESSION_SECRET"),
};
