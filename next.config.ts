import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Classic fetch caching (next.revalidate + tags) keeps GitHub calls cheap
  // and is simpler for an auth-gated, fully dynamic admin app.
  cacheComponents: false,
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
