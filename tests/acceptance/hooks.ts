// Lets plain Node import the app's TypeScript and JSX, compiled with the SWC
// that ships inside Next, so the suite needs no test framework or bundler.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadBindings, transformSync } from 'next/dist/build/swc/index.js';

await loadBindings();

const sourceRoot = path.resolve(import.meta.dirname, '../../src');
const extensions = ['', '.ts', '.tsx', '/index.ts'];

// The only pieces that need the Next compiler or a request to exist.
const stubs: Record<string, string> = {
  'next/cache': 'exports.cacheLife = () => {}; exports.cacheTag = () => {};',
  'next/font/google': `module.exports = new Proxy({}, {
    get: () => () => ({ className: 'font', variable: 'font-variable' }),
  });`,
};

function findSource(target: string) {
  return extensions
    .map((extension) => target + extension)
    .find((file) => existsSync(file) && statSync(file).isFile());
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    const fromApp = context.parentURL?.startsWith(
      pathToFileURL(sourceRoot).href
    );
    if (fromApp && specifier in stubs) {
      return {
        url: `stub:${specifier}`,
        format: 'commonjs',
        shortCircuit: true,
      };
    }
    if (specifier.endsWith('.css')) {
      return { url: 'stub:css', format: 'commonjs', shortCircuit: true };
    }

    let target: string | undefined;
    if (specifier.startsWith('~/')) {
      target = path.join(sourceRoot, specifier.slice(2));
    } else if (fromApp && specifier.startsWith('.')) {
      const parent = path.dirname(fileURLToPath(context.parentURL ?? ''));
      target = path.resolve(parent, specifier);
    }
    const file = target && findSource(target);
    if (file) {
      return { url: pathToFileURL(file).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },

  load(url, context, nextLoad) {
    if (url.startsWith('stub:')) {
      const source = stubs[url.slice('stub:'.length)] ?? '';
      return { format: 'commonjs', source, shortCircuit: true };
    }
    const isSource =
      url.startsWith(pathToFileURL(sourceRoot).href) && /\.tsx?$/.test(url);
    if (!isSource) return nextLoad(url, context);

    const filename = fileURLToPath(url);
    const { code } = transformSync(readFileSync(filename, 'utf8'), {
      filename,
      sourceMaps: 'inline',
      module: { type: 'commonjs', exportInteropAnnotation: true },
      jsc: {
        parser: { syntax: 'typescript', tsx: filename.endsWith('.tsx') },
        transform: { react: { runtime: 'automatic' } },
        target: 'es2022',
      },
    });
    return { format: 'commonjs', source: code, shortCircuit: true };
  },
});
