import type { NextConfig } from "next";
import { resolve } from "node:path";

const nextConfig: NextConfig = {
  ...(process.env.VF_PACKAGE === "1"
    ? {
        output: "standalone" as const,
        outputFileTracingExcludes: {
          "/*": [
            "./.env*",
            "./.data/**/*",
            "./public/imports/**/*",
            "./public/narration/**/*",
            "./dist/**/*",
            "./out/**/*",
          ],
        },
        // Packaged apps can run from a read-only volume.
        images: { unoptimized: true },
      }
    : {}),
  // Absolute path — Next/Turbopack warns when this is relative.
  turbopack: {
    root: resolve("."),
  },

  // Remotion's renderer/bundler are heavy node-only packages (they shell out
  // to esbuild + a headless browser). Keep them out of the bundler graph so
  // the /api/render route requires them at runtime instead.
  serverExternalPackages: ["@remotion/bundler", "@remotion/renderer", "@mastra/libsql", "esbuild"],

  // The Cascade browser preview proxies to 127.0.0.1:<port>, which Next.js
  // treats as cross-origin from the canonical http://localhost:3000 and
  // blocks dev-only resources (HMR socket, _next/static, _next/webpack-hmr).
  // Without this, the JS bundle never attaches in the preview iframe, so
  // form submits fall back to default browser GET behavior and the page
  // just reloads on Send. Allow 127.0.0.1 and any local/LAN origin in dev.
  allowedDevOrigins: [
    ...(process.env.VIBEFRAMES_DEV_ORIGIN ? [process.env.VIBEFRAMES_DEV_ORIGIN] : []),
    "127.0.0.1",
    "localhost",
    "192.168.1.4",
    "*.local-credentialless.webcontainer.io",
  ],
};

export default nextConfig;
