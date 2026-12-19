import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@jarvis/core", "@jarvis/voice"],
};

export default nextConfig;
