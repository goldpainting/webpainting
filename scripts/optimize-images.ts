// Writes resized WebP variants of every image in public/ to public/_img, where
// src/lib/image-loader.ts reads them. Runs before `dev` and `build`, and only
// processes images that are new or changed since the last run.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import imageWidths from '../src/lib/image-widths.json' with { type: 'json' };

type Manifest = {
  images: Record<string, string>;
  settings: string;
};

const PUBLIC_DIR = 'public';
const OUTPUT_DIR = path.join(PUBLIC_DIR, '_img');
const MANIFEST = path.join('scripts', 'optimized-images.json');
const QUALITY = 75;
const PARALLEL_IMAGES = 4;

const { deviceSizes, imageSizes } = imageWidths;
const widths = [...imageSizes, ...deviceSizes];
const settings = `${widths.join(',')}@${QUALITY}`;

const variantPath = (source: string, width: number) =>
  path.join(OUTPUT_DIR, `${source}-${width}.webp`);

const readPreviousImages = async (): Promise<Manifest['images']> => {
  if (!existsSync(MANIFEST)) {
    return {};
  }
  const manifest = JSON.parse(await readFile(MANIFEST, 'utf-8')) as Manifest;
  return manifest.settings === settings ? manifest.images : {};
};

const listSources = async () => {
  const entries = await readdir(PUBLIC_DIR, {
    recursive: true,
    withFileTypes: true,
  });
  return entries
    .filter(
      (entry) => entry.isFile() && /\.(?:jpe?g|png|webp)$/i.test(entry.name)
    )
    .map((entry) =>
      path
        .relative(PUBLIC_DIR, path.join(entry.parentPath, entry.name))
        .replaceAll('\\', '/')
    )
    .filter((source) => !source.startsWith('_'))
    .toSorted();
};

const previous = await readPreviousImages();
const sources = await listSources();
const hashes = await Promise.all(
  sources.map(async (source) => {
    const content = await readFile(path.join(PUBLIC_DIR, source));
    return {
      hash: createHash('sha1').update(content).digest('hex'),
      source,
    };
  })
);
const images = Object.fromEntries(
  hashes.map(({ hash, source }) => [source, hash])
);
const pending = hashes
  .filter(
    ({ hash, source }) =>
      previous[source] !== hash ||
      widths.some((width) => !existsSync(variantPath(source, width)))
  )
  .map(({ source }) => source);
const removed = Object.keys(previous).filter((source) => !(source in images));

await Promise.all(
  removed.flatMap((source) =>
    widths.map((width) => rm(variantPath(source, width), { force: true }))
  )
);

if (pending.length > 0) {
  // Installed by Next.js as its own image dependency.
  const { default: sharp } = await import('sharp');

  const optimize = async (source: string) => {
    await mkdir(path.dirname(path.join(OUTPUT_DIR, source)), {
      recursive: true,
    });
    const image = sharp(path.join(PUBLIC_DIR, source)).rotate();
    await Promise.all(
      widths.map((width) =>
        image
          .clone()
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: QUALITY })
          .toFile(variantPath(source, width))
      )
    );
  };

  const queue = [...pending];
  const worker = async (): Promise<void> => {
    const next = queue.shift();
    if (next) {
      await optimize(next);
      await worker();
    }
  };
  await Promise.all(Array.from({ length: PARALLEL_IMAGES }, worker));
}

if (pending.length > 0 || removed.length > 0) {
  const manifest: Manifest = { images, settings };
  await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
}
console.log(
  `Images: ${pending.length} optimized, ${removed.length} removed, ${Object.keys(images).length} total`
);
