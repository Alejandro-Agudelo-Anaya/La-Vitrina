import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    cpus: 1,
    webpackBuildWorker: false,
  },
};

export default nextConfig;
