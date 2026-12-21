import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@neondatabase/serverless", "nodemailer", "web-push"],
  transpilePackages: ["@linecut/shared"],
};

export default nextConfig;
