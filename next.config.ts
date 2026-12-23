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
    // Every photo in public/ is already a resized WebP (1600px wide at most),
    // so serve the files as static assets and spend none of the Vercel Hobby
    // Image Optimization quota (transformations, cache reads and writes).
    unoptimized: true,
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
