import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadApp } from './load.ts';
import { attributeValues, pages } from './site.ts';

type SiteConfig = typeof import('../../src/app/siteConfig.ts');

const { indexedRoutes } = loadApp('app/siteConfig.ts') as SiteConfig;
const publicFolder = path.resolve(import.meta.dirname, '../../public');
const routes = new Set(pages.map((page) => page.route));

describe('pages', () => {
  it('finds a page for every route the site promises to search engines', () => {
    const missing = indexedRoutes.filter((route) => !routes.has(route));
    assert.deepEqual(missing, []);
  });

  for (const { route, html, metadata } of pages) {
    it(`${route} renders with its own title, description and canonical`, () => {
      const headings = html.match(/<h1[\s>]/g) ?? [];
      assert.equal(headings.length, 1, 'expected exactly one <h1>');
      assert.ok(metadata.title, 'no title');
      assert.ok(metadata.description, 'no description');
      // Without its own canonical a page inherits "/" from the root layout, and
      // Google drops it as a copy of the home page.
      assert.equal(metadata.alternates?.canonical, route);
    });
  }

  it('gives no two pages the same title', () => {
    const titles = pages.map(({ metadata }) => JSON.stringify(metadata.title));
    const repeated = titles.filter((title, i) => titles.indexOf(title) !== i);
    assert.deepEqual(repeated, []);
  });

  it('links only to pages and files that exist', () => {
    const broken = pages.flatMap(({ route, html }) =>
      attributeValues(html, 'a', 'href')
        .filter((href) => href.startsWith('/'))
        .map((href) => new URL(href, 'http://site.test').pathname)
        .filter(
          (target) =>
            !routes.has(target) && !existsSync(path.join(publicFolder, target))
        )
        .map((target) => `${route} -> ${target}`)
    );
    assert.deepEqual(broken, []);
  });

  it('shows only images that exist in public/', () => {
    const missing = pages.flatMap(({ route, html }) =>
      attributeValues(html, 'img', 'src')
        .map((src) => {
          const url = new URL(src, 'http://site.test');
          return url.searchParams.get('url') ?? src;
        })
        .filter((src) => src.startsWith('/'))
        .filter(
          (src) => !existsSync(path.join(publicFolder, decodeURIComponent(src)))
        )
        .map((src) => `${route} -> ${src}`)
    );
    assert.deepEqual(missing, []);
  });
});
