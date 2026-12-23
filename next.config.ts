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
    // Keep the Vercel Hobby Image Optimization quota in check. Cache reads are
    // billed per 8 KB served, so every source photo in public/ is already a
    // WebP no wider than 1600px, and only a few small WebP variants are made:
    // four widths for photos (no 1920+ variants), three for logos and icons,
    // one quality level, and a 31-day cache instead of 4 hours.
    deviceSizes: [640, 828, 1200, 1600],
    imageSizes: [128, 256, 384],
    qualities: [70],
    formats: ['image/webp'],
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
