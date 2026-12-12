import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@thaipham-coder/ui"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.phamhongthai.cv" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  cacheComponents: true,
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
