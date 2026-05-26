import type { NextConfig } from "next";

const config: NextConfig = {
  // The designer-extension iframe (running on a different origin during dev
  // and on a different subdomain in prod) calls these API routes from inside
  // the Webflow Designer canvas. CORS must allow webflow.com + our extension
  // host. App-router route handlers handle this case-by-case in headers().
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Credentials", value: "true" },
          { key: "Access-Control-Allow-Origin", value: "*" },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET,POST,DELETE,OPTIONS",
          },
          {
            key: "Access-Control-Allow-Headers",
            value: "Content-Type, Authorization, X-Webflow-Site-Id",
          },
        ],
      },
    ];
  },
};

export default config;
