import type { NextConfig } from "next";

const isLegacyStaticExport = process.env.AMPLIFY_LEGACY_STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  output: isLegacyStaticExport ? "export" : undefined,
  images: {
    unoptimized: isLegacyStaticExport,
  },
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    cpus: 1,
    webpackBuildWorker: false,
  },
};

export default nextConfig;
