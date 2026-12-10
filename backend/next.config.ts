import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@neondatabase/serverless"],
  transpilePackages: ["@linecut/shared"],
};

export default nextConfig;
