import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const config: NextConfig = {
  turbopack: {
    root: projectRoot,
  },
  cacheComponents: true,
  partialPrefetching: true,
  typedRoutes: true,
  reactCompiler: true,
  agentRules: false,
  experimental: {
    turbopackRustReactCompiler: true,
    turbopackLazyDynamicImports: true,
    agentUpgrade: false, // 16.5+ writes an AGENTS.md block when enabled; security alerts come from the SessionStart hook
  },
  async redirects() {
    return [
      {
        source: '/interior-painting-upgrade',
        destination: '/interior-painting',
        permanent: true,
      },
      {
        source: '/exterior-painting-upgrade',
        destination: '/exterior-painting',
        permanent: true,
      },
      {
        source: '/cabinet-painting-mejor',
        destination: '/cabinet-painting',
        permanent: true,
      },
      {
        source: '/painters-sarasota-fl',
        destination: '/sarasota',
        permanent: true,
      },
      {
        source: '/cabinet-refinishing-painting',
        destination: '/cabinet-painting',
        permanent: true,
      },
      {
        source: '/residential-painting',
        destination: '/',
        permanent: true,
      },
    ];
  },
  images: {
    // Keep the Vercel Hobby Image Optimization quota (cache reads are billed
    // per 8 KB) in check: cap the widest variant at 1920px instead of 3840px
    // and keep optimized images cached for 31 days instead of 4 hours.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    minimumCacheTTL: 2_678_400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.leadconnectorhq.com',
      },
      {
        protocol: 'https',
        hostname: 'lionpaintingservicesfl.com',
      },
      {
        protocol: 'https',
        hostname: 'assets.cdn.filesafe.space',
      },
    ],
  },
};

export default config;
