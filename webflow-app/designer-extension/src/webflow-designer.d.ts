/**
 * Ambient typing for the global `webflow` object injected by Webflow's
 * Designer SDK script. We only call a few methods, so we narrow to those —
 * the official @webflow/designer-extension-typings package can replace this
 * file when we install it.
 */
declare global {
  interface WebflowSiteInfo {
    siteId: string;
    siteName: string;
    shortName: string;
  }

  interface WebflowDesignerAPI {
    getSiteInfo(): Promise<WebflowSiteInfo>;
    notify(opts: { type: "Info" | "Success" | "Error"; message: string }): Promise<void>;
  }

  // eslint-disable-next-line no-var
  var webflow: WebflowDesignerAPI | undefined;
}

export {};
