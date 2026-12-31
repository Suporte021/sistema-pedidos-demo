import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["pg", "web-push"],
  allowedDevOrigins: ["127.0.0.1", "localhost"],
};

export default nextConfig;
