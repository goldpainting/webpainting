import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const sourceRoot = path.resolve(import.meta.dirname, '../../src');

/**
 * Loads one file of the app. Use it instead of `import`: the hooks compile the
 * app to CommonJS, and only `require` gives its default exports back untouched.
 * @param file - Path inside `src/`.
 */
export function loadApp(file: string): unknown {
  return require(path.join(sourceRoot, file));
}
