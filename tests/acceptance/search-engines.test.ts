import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { MetadataRoute } from 'next';
import nextConfig from '../../next.config.ts';
import { loadApp } from './load.ts';
import { pages, removedRoutes } from './site.ts';

const siteUrl = 'https://lionpaintingservicesfl.com';
const routes = new Set(pages.map((page) => page.route));

const { default: sitemap } = loadApp('app/sitemap.ts') as {
  default: () => Promise<MetadataRoute.Sitemap>;
};
const { default: robots } = loadApp('app/robots.ts') as {
  default: () => MetadataRoute.Robots;
};

function isHidden({ metadata }: (typeof pages)[number]) {
  const rules = metadata.robots;
  return typeof rules === 'object' && rules?.index === false;
}

describe('search engines', () => {
  it('lists in the sitemap every page that may be indexed, and nothing else', async () => {
    const entries = await sitemap();
    const listed = entries.map(({ url }) => url);
    const expected = pages
      .filter((page) => !isHidden(page))
      .map(({ route }) => `${siteUrl}${route}`);
    assert.deepEqual(listed.toSorted(), expected.toSorted());
  });

  it('lets crawlers in, points them to the sitemap and keeps them off the API', () => {
    const { rules, sitemap: sitemapUrl } = robots();
    const [rule] = [rules].flat();
    assert.equal(rule?.allow, '/');
    assert.ok([rule.disallow].flat().includes('/api/'));
    assert.equal(sitemapUrl, `${siteUrl}/sitemap.xml`);
  });

  it('answers 410 with noindex on the pages removed on purpose', () => {
    assert.deepEqual(removedRoutes.map(({ route }) => route).toSorted(), [
      '/commercial-painting',
      '/deck-fence-painting',
      '/painters-st-petersburg-fl',
      '/pressure-washing',
      '/privacy-policy',
      '/roof-painting',
      '/terms-condition',
    ]);
    for (const { route, handler } of removedRoutes) {
      const response = handler.GET();
      assert.equal(response.status, 410, route);
      assert.equal(response.headers.get('x-robots-tag'), 'noindex', route);
    }
  });

  it('sends retired addresses to a page that exists, for good', async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    assert.ok(redirects.length > 0);
    for (const { source, destination, permanent } of redirects) {
      assert.ok(routes.has(destination), `${source} -> ${destination}`);
      assert.equal(permanent, true, source);
      assert.ok(!routes.has(source), `${source} hides a real page`);
    }
  });
});
