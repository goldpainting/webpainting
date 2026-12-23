// Asks the running site for every image of every page in the sitemap, in every
// size. Run it after a change to images: `node scripts/verify/images.ts`.
import process from 'node:process';

const site = `http://localhost:${process.env.VERIFY_PORT ?? '3000'}`;

const sitemapResponse = await fetch(`${site}/sitemap.xml`);
const sitemap = await sitemapResponse.text();
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (match) => new URL(match[1] ?? '').pathname
);

const imagesByPage = await Promise.all(
  pages.map(async (page) => {
    const response = await fetch(site + page);
    const html = await response.text();
    return [...html.matchAll(/<img\b[^>]*>/g)].flatMap(([tag]) => {
      const src = /\ssrc="([^"]+)"/.exec(tag)?.[1] ?? '';
      const srcSet = /\ssrcset="([^"]+)"/i.exec(tag)?.[1] ?? '';
      const sizes = srcSet.split(', ').map((entry) => entry.split(' ')[0]);
      return [src, ...sizes].filter((url) => url?.startsWith('/'));
    });
  })
);
const images = [...new Set(imagesByPage.flat())] as string[];

const answers = await Promise.all(
  images.map(async (image) => {
    const response = await fetch(site + image.replaceAll('&amp;', '&'));
    await response.arrayBuffer();
    const type = response.headers.get('content-type') ?? '';
    const isFine = response.ok && type.startsWith('image/');
    // Going through /_next/image spends the Vercel quota this site avoids.
    return isFine && !image.startsWith('/_next/image')
      ? undefined
      : `${response.status} ${type} ${image}`;
  })
);
const problems = answers.filter((answer) => answer !== undefined);

console.log(
  `${pages.length} pages, ${images.length} images, ${problems.length} problems`
);
for (const problem of problems) console.log(problem);
process.exitCode = pages.length > 0 && problems.length === 0 ? 0 : 1;
