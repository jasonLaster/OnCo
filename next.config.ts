import type { NextConfig } from "next";

const buildWorkers = Number(process.env.NEXT_BUILD_WORKERS);
const skipTypecheck = process.env.NEXT_SKIP_TYPECHECK === "1";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  ...(skipTypecheck ? { typescript: { ignoreBuildErrors: true } } : {}),
  ...(Number.isInteger(buildWorkers) && buildWorkers > 0 ? { experimental: { cpus: buildWorkers } } : {}),
  turbopack: {
    resolveAlias: {
      "@/data/i18n/ar": { browser: "./.convex-edition/client/i18n-ar.js" },
      "@/data/i18n/de": { browser: "./.convex-edition/client/i18n-de.js" },
      "@/data/i18n/es": { browser: "./.convex-edition/client/i18n-es.js" },
      "@/data/i18n/fr": { browser: "./.convex-edition/client/i18n-fr.js" },
      "@/data/i18n/hi": { browser: "./.convex-edition/client/i18n-hi.js" },
      "@/data/i18n/ja": { browser: "./.convex-edition/client/i18n-ja.js" },
      "@/data/i18n/pt": { browser: "./.convex-edition/client/i18n-pt.js" },
      "@/data/i18n/zh": { browser: "./.convex-edition/client/i18n-zh.js" },
      "@/data/simple": { browser: "./.convex-edition/client/simple.js" },
    },
  },
};

export default nextConfig;
