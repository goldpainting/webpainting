# Feature: custom carpentry section inside goldpainting

Objective: move the standalone carpentry landing (repo `carpinteria`) into this site as a service page, and list it in the home services area and the Services menu.
Branch: `feat/custom-carpentry` (cut from `f11ff1a`; the uncommitted TypeScript 7 work stays uncommitted and is never staged). Delivery: `ask-on-risk`, forecast ~1,500 authored lines (mostly the ported page and its copy).
Test runner: none (no `test` script). Checks: `npm run check`, `next build`, Browser pane at 375px and 320px.

## Specs

- S1. Carpentry is not a separate site. User, verbatim: "hay una confusion, no era otra pagina aparte era lo de carpinteria era pa estar en la misma pagina de goldpaintint mueve todo que va ser una seccion de carpinteria asi como dice el audio que te comparti escuchalo".
- S2. Home services area. Client audio, verbatim: "eso se va a agregar en el, lógicamente, en la home, donde está interior, donde están los servicios que dice que está la landing de interior, eeeh, exterior yyy, y gabinetes. Ahí vamos a agregar otra pantalla que la gente mire, que diga carpintería, otra que diga wallpaper, instalación y removal, eh, otra que diga, eh, flooring, que es instalación de pisos, ahí mismo".
- S3. Services menu. Client audio, verbatim: "en la misma home hay un área que dice servicios que uno le pucha y ahí te despliega y te dicen todos los titulitos. Y entonces en esa área también va a ir que tenemos carpintería y que tenemos todo."
- S4. SEO. User, verbatim: "usa skill de de seo de los que tgengo usar el mas recomeondado".
- S5. Copy stays the client's PDF text, as in the carpentry repo. User, verbatim (earlier request): "falto pasarte este pdf que el quiere esta estrucutra con este texto igual que siga el orden de la pagian de pintura".
- Assumption A1: route `/custom-carpentry`, copy and images ported from `carpinteria/src/app/content/carpentryContent.ts` and `carpinteria/public/carpentry/*.webp` unchanged.
- Assumption A2: the page reuses this site's `EstimateRequestForm` and `/api/estimate` as they are (no photo upload), so the public form API is not touched.
- Assumption A3: Wallpaper and Flooring get no page or card until the client sends their copy (no invented pages).
- Context (not a requirement): the client is thinking about renaming the company to add remodeling; no rename is in scope.

## Tasks

- T1 [S1, S5, A1, A2] Port the landing to `src/app/custom-carpentry/` with its components, content, schema and images; internal links instead of absolute main-site URLs. Route: inline (no writer reason: one unit). Status: done, `3ac50de`.
- T2 [S2, S3] Home services card, Services menu entry and footer link for Custom Carpentry. Route: inline. Status: done, `42ae3fc` (one `serviceLinks` entry feeds the menu, footer and the service lists on other pages).
- T3 [S4] SEO pass with `nextjs-seo` (metadata, canonical, JSON-LD, `indexedRoutes`/sitemap, internal links). Route: inline. Status: done, in `3ac50de` (metadata, canonical, OG/Twitter, WebPage+Service JSON-LD pointing to the layout's `/#housepainter`, `indexedRoutes`) and `42ae3fc` (home card and nav links).
- T4 [S2, A3] Wallpaper and Flooring cards and pages. Route: inline. Status: blocked, waiting for the client's copy.
- T5 [S1-S5] Verify (check gate and build on a clean copy of the committed tree, Browser pane at 375/320px), then merge into `main` (no push without a request). Route: inline. Status: checks done (see L5); merge pending.

## Log

- L1 (2026-12-18, user, verbatim): "usa skill de de seo de los que tgengo usar el mas recomeondado" / "hay una confusion, no era otra pagina aparte era lo de carpinteria era pa estar en la misma pagina de goldpaintint mueve todo que va ser una seccion de carpinteria asi como dice el audio que te comparti escuchalo"
- L2 (2026-12-18): client audio `WhatsApp Ptt 2026-12-17 at 8.37.17 AM.ogg` transcribed with ElevenLabs Scribe; quoted in S2 and S3.
- L3 (2026-12-18): user chose ODD. Shared files (`src/app/page.tsx`, `navigationData.ts`, `landingCards.ts`) hold uncommitted TS7 hunks; commits stage only this feature's hunks via `git apply --cached`.
- L4 (2026-12-18): the local pre-commit hook (untracked `.husky/` + `lint-staged.config.mjs`) runs `tsc` on the whole working tree, which mixes HEAD-based files with the unstaged TS7 edits and fails on code this feature does not touch. T2 was committed from a clean clone of the branch after running the hook's commands there (`ultracite fix`, `tsc --noEmit`). The clean tree also caught `Array#toSorted` (TS lib is ES2022 without the TS7 tsconfig); fixed by ordering `cityPageHref` explicitly and amended into T1 before anything left the machine.
- L5 (2026-12-18) evidence on the committed tree (clean clone, no TS7 edits): `npm run check` pass; `next build` compiled, 72/72 static pages, `/custom-carpentry` static (the trailing `UpgradeNudgeError` is Next's 16.5.3 upgrade notice). Built HTML has the H1, sections, canonical `https://lionpaintingservicesfl.com/custom-carpentry`, FAQ JSON-LD and absolute OG image; the home links the route; `sitemap.xml` lists it. Browser pane (dev): one H1, 0 broken images, 0 horizontal overflow at 375px and 320px, card visible at 320px, 4-column services grid at 1280px, no console errors.
- L6 (2026-12-18): Engram mirror `odd/custom-carpentry-section/tasks` pending: the memory server refused writes in this session ("host session already ended").
