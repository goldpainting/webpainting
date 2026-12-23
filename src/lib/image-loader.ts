'use client';

const PREBUILT_SOURCE = /^\/(?!_).+\.(?:jpe?g|png|webp)$/i;

/**
 * Serves the WebP variants that `scripts/optimize-images.ts` writes to
 * `public/_img`, so next/image never spends Vercel Image Optimization quota.
 * Anything else (SVG, remote or bundled images) is served as is.
 */
export default function imageLoader({
  src,
  width,
}: {
  src: string;
  width: number;
}) {
  return PREBUILT_SOURCE.test(src)
    ? encodeURI(`/_img${src}-${width}.webp`)
    : src;
}
