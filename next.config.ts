import type { NextConfig } from "next";

// cacheComponents is off: every page here is private and per-request, so there is nothing to prerender.
const nextConfig: NextConfig = {
  // The phone reaches `npm run dev:lan` by the laptop's home Wi-Fi address.
  // shortcut: assumes the router hands out 192.168.0.x; add the new range if the address changes.
  allowedDevOrigins: ["192.168.0.*"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
