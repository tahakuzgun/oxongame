import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@oxongames/shared", "@oxongames/db"]
};

export default nextConfig;
