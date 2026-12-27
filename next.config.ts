import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/adapter-libsql"],
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};

export default nextConfig;
