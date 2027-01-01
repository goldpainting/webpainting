// lint-staged.config.mjs
// Pre-commit: Ultracite (oxlint + oxfmt) fixes staged files, then tsrs type-checks the project.

// Folders the oxlint/oxfmt configs ignore. Ultracite exits with an error when
// every file it is given is ignored, so a commit touching only these folders
// would fail; filter them out here and skip the task when nothing is left.
const ignoredPath = /[\\/](\.agents|\.claude|\.continue|\.atl|doc|public)[\\/]/;
const ignoredFile = /\.md$/;

/** @param {string[]} files - Absolute paths of the staged files. */
const ultraciteFix = (files) => {
  const targets = files.filter(
    (file) => !ignoredPath.test(file) && !ignoredFile.test(file)
  );
  return targets.length > 0
    ? [`ultracite fix ${targets.map((file) => JSON.stringify(file)).join(' ')}`]
    : [];
};

const config = {
  '*.{js,jsx,ts,tsx,mjs,cjs,mts,cts,json,jsonc,css,scss,md,mdx,yml,yaml,html}':
    ultraciteFix,

  // TypeScript type checking runs on the whole project, not only staged files
  '*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}': () => 'tsrs --noEmit',
};

export default config;
