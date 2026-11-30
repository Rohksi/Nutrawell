import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite (local embedded Postgres) ships WASM and must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  experimental: {
    // Meal photos are resized in the browser, but give uploads some headroom.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
