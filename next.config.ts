import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // PDF bukti membaca font dari assets/fonts saat runtime: ikutkan ke bundle serverless.
  outputFileTracingIncludes: {
    '/api/receipt/[code]': ['./assets/fonts/**/*.ttf'],
  },
  serverExternalPackages: ['@react-pdf/renderer'],
  partialPrefetching: true,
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
