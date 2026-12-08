import path from "node:path";
import type { NextConfig } from "next";

// Product photos come from Strapi's media library: locally from STRAPI_URL/uploads,
// in production from the upload provider's host (MEDIA_URL, e.g. an S3 bucket or Cloudinary).
const strapi = new URL(process.env.STRAPI_URL ?? "http://localhost:1337");
const media = process.env.MEDIA_URL ? new URL(process.env.MEDIA_URL) : null;
const isLocal = ["localhost", "127.0.0.1", "::1"].includes(strapi.hostname);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // Strapi content: kept until a Publish expires it through the webhook (/api/revalidate).
    // Hourly background revalidation is only a safety net in case a webhook call is missed.
    // stale 300s (5 min): a full page load is always fresh after Publish; an open tab's in-app navigation may reuse
    // a prefetched page for up to 5 min. Below 5 min Next keeps the data out of the instant-navigation App Shell.
    cms: { stale: 300, revalidate: 3600, expire: 31536000 },
  },
  images: {
    remotePatterns: [new URL(`${strapi.origin}/uploads/**`), ...(media ? [new URL(`${media.origin}/**`)] : [])],
    // only when Strapi itself runs on this machine (development)
    dangerouslyAllowLocalIP: isLocal,
  },
  // the repo root also has a lockfile (for the dev runner); this app's root is web/
  // Tailwind CSS v4 through its Turbopack loader (setup in src/app/globals.css)
  turbopack: { root: path.join(__dirname), rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } } },
  experimental: {
    // Development only. Next 16.5 sends React's server-component debug info over the dev WebSocket by default, so
    // after a full page load (e.g. the language switch) it arrives once the page is already on screen, and the
    // React DevTools extension (8.0) then throws "The children should not have changed if we pass in the same set."
    // Off, the debug info comes inside the page itself, as in Next 15. Builds for production are not affected.
    reactDebugChannel: false,
  },
};

export default nextConfig;
