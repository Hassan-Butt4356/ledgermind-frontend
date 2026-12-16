import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // a small self-contained server for the Docker image
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  allowedDevOrigins: ["127.0.0.1"], // dev only: next dev serves its scripts to localhost alone by default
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
