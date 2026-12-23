// Finds every page of the site and renders it to HTML, inside the root layout.
import { existsSync, globSync } from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import { createElement } from 'react';
import { prerender } from 'react-dom/static';
import { loadApp } from './load.ts';

const appRoot = path.resolve(import.meta.dirname, '../../src/app');

type RouteParams = Record<string, string>;
type PageProps = {
  params: Promise<RouteParams>;
  searchParams: Promise<Record<string, string>>;
};
type PageModule = {
  default: React.ComponentType<PageProps>;
  metadata?: Metadata;
  generateMetadata?: (props: PageProps) => Promise<Metadata>;
  generateStaticParams?: () => RouteParams[];
};
type LayoutModule = {
  default: React.ComponentType<{ children: React.ReactNode }>;
  metadata?: Metadata;
};

export type SitePage = { route: string; html: string; metadata: Metadata };

function filesNamed(name: string) {
  return globSync(`**/${name}`, { cwd: appRoot }).map((file) =>
    file.replaceAll('\\', '/')
  );
}

function routeOf(file: string, params: RouteParams = {}) {
  const segments = file
    .split('/')
    .slice(0, -1)
    .map((segment) =>
      segment.startsWith('[') ? params[segment.slice(1, -1)] : segment
    );
  return `/${segments.join('/')}`;
}

async function toHtml(element: React.ReactNode) {
  const errors: unknown[] = [];
  const { prelude } = await prerender(element, {
    onError: (error) => {
      errors.push(error);
    },
  });
  const html = await new Response(prelude).text();
  // React turns an error inside <Suspense> into its fallback; here it is a failure.
  if (errors.length > 0) throw errors[0];
  return html;
}

const root = loadApp('app/layout.tsx') as LayoutModule;

async function loadPage(file: string, params: RouteParams): Promise<SitePage> {
  const page = loadApp(`app/${file}`) as PageModule;
  const folderLayout = `${path.posix.dirname(file)}/layout.tsx`;
  const layoutMetadata = existsSync(path.join(appRoot, folderLayout))
    ? (loadApp(`app/${folderLayout}`) as LayoutModule).metadata
    : {};
  const props = {
    params: Promise.resolve(params),
    searchParams: Promise.resolve({}),
  };

  return {
    route: routeOf(file, params),
    html: await toHtml(
      createElement(root.default, null, createElement(page.default, props))
    ),
    // Next merges metadata this way: the closest file wins, key by key.
    metadata: {
      ...root.metadata,
      ...layoutMetadata,
      ...page.metadata,
      ...(await page.generateMetadata?.(props)),
    },
  };
}

export const pages = await Promise.all(
  filesNamed('page.tsx').flatMap((file) => {
    const page = loadApp(`app/${file}`) as PageModule;
    const variants = page.generateStaticParams?.() ?? [{}];
    return variants.map((params) => loadPage(file, params));
  })
);

export const removedRoutes = filesNamed('route.ts')
  .filter((file) => !file.startsWith('api/'))
  .map((file) => ({
    route: routeOf(file),
    handler: loadApp(`app/${file}`) as { GET: () => Response },
  }));

/** Every value of one attribute in a page, with HTML entities decoded. */
export function attributeValues(html: string, tag: string, attribute: string) {
  const pattern = new RegExp(`<${tag}\\b[^>]*?\\s${attribute}="([^"]*)"`, 'gi');
  return [...html.matchAll(pattern)].map((match) =>
    (match[1] ?? '').replaceAll('&amp;', '&').replaceAll('&#x27;', "'")
  );
}
