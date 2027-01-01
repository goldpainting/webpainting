# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

## Project

Marketing and lead-capture site for Gold Lion Painting Inc, house painters in Manatee and Sarasota County, Florida (`https://lionpaintingservicesfl.com`). The site copy is English for a US audience. The GitHub repo is public, so nothing private goes into a commit. `README.md` is the create-t3-app boilerplate and says nothing about this project.

## Checks

- Run `bash scripts/check.sh` before calling a change done. It runs lint (`ultracite check --type-aware`), types (`tsrs --noEmit`) and `tests/acceptance/`, in about 15 seconds and without secrets. In cloud sessions a Stop hook runs it by itself.
- To see a change working, follow `.claude/skills/verify/SKILL.md`: it starts the site with a fake email server and a fake Gemini, so trying a form never emails the company.
- `tests/security/` is not part of `check.sh`. After changing an API route or `src/server/email.ts`, run `node --import ./tests/acceptance/setup.ts --test "tests/security/**/*.test.ts"`.
- When an acceptance test fails, the page or route is wrong until proven otherwise. Do not edit the test to make it pass: each one guards something that costs customers or search ranking.
- Husky runs lint-staged and `tsc` on commit, and `npm run check` on push. Do not skip them: a push to `main` goes straight to production on Vercel. From a worktree under `.claude/worktrees/`, lint-staged skips every file because the path contains `.claude`, so run `scripts/check.sh` there.
- Lint rules are turned off only in `oxlint.config.ts`, never inline, so the exceptions stay in one reviewed place. The ones under "Progressive migration" are old debt: turn them back on one at a time. oxfmt also formats; there is no ESLint or Prettier.
- Do not run `drizzle-kit`. `src/server/db/`, `drizzle.config.ts` and `start-database.sh` are leftover scaffolding: nothing imports them and the site has no database, so a command there could only reach a database that belongs to something else.

## Copy and business facts

- The service pages (except `custom-carpentry`) and the area pages render their text from `doc/infor_services/*.md` and `doc/info-areas/*.md`. That text is the client's: change the `.md` first, and never invent or replace copy without an explicit request. `src/app/content/markdownContent.ts` reads the client's own notation (`H1:` lines, `✔` items, question lines ending in `?`), so a small format change can drop a section without an error.
- The home page, `custom-carpentry` and the blog keep their copy in TypeScript. `doc/landing-home/home.md` and `doc/home-lading/home.md` are not read by any code, so editing them changes nothing.
- Business facts live in `src/app/siteConfig.ts`, but the phone and the email are also typed by hand in several components, in `src/server/email.ts` and in the chatbot prompt. When one changes, search for the old value everywhere. The Google rating and review count are typed by hand too and appear in the structured data, so they must match the real Google profile.

## Search engines

- A new public page needs its own canonical, because it inherits `/` from the root layout otherwise and Google drops it as a copy of the home page. It also goes in `indexedRoutes`, which feeds the sitemap; blog posts and categories are added by themselves.
- The `route.ts` files that answer 410 (`roof-painting`, `privacy-policy` and others) are pages removed on purpose. Do not bring them back or redirect them without asking. Other retired URLs redirect from `next.config.ts`.

## Next.js

- Cache Components is on and every page prerenders. Reading `searchParams`, `cookies()` or `headers()` outside `<Suspense>`, or calling `new Date()` at render without `'use cache'`, breaks the build. `export const runtime` is not allowed.
- Keep `agentRules: false` and `agentUpgrade: false` in `next.config.ts`, or `next dev` creates an `AGENTS.md` that competes with this file.

## Customer data

- `/api/estimate` and the chatbot's `createServiceAppointment` tool email the customer's name, phone and address to the company, and nothing else stores them: if the email fails, the lead is lost. Keep answering an error in that case, so the form tells the customer to call.
- Everything a customer types is escaped before it goes into an email (`escapeHtml` in `src/server/email.ts`). A new field needs the same.
- The chatbot offers two fixed windows (8-10 AM and 4-6 PM, New York time) and must never give a price. Those are business decisions, not defaults to improve.
- The public API routes cap every text field with `src/lib/request-limits.ts`, and the forms use the same numbers. A new field needs both. The same file sets how many requests one visitor can send (`src/server/rate-limit.ts`, counted in memory per server instance). Errors go to the server log; the visitor only gets a fixed code.

## Code

- Images skip Vercel Image Optimization (Hobby quota): `src/lib/image-loader.ts` serves the WebP variants that `scripts/optimize-images.ts` writes to `public/_img`. Add or replace originals in `public/` as usual; `dev` and `build` generate the missing variants (or run `npm run images`). Commit `public/_img` and `scripts/optimized-images.json` with the original, and never edit them by hand. Widths live in `src/lib/image-widths.json`.
- The import alias is `~/*` for `src/*`, not `@/`.
- Settings are read through `src/env.ts`, which stops the build when a required one is missing; raw `process.env` skips that. Never read, print or store the values: they include the company's email password.
- Use `type` rather than `interface`, named exports except for Next.js pages and layouts, and no `useMemo` or `useCallback` without a documented reason, since the React Compiler already does it. Reuse the theme tokens in `src/styles/globals.css` and the shared components before adding new ones.
