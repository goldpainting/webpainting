---
name: verify
description: Check a change in goldpainting by really running the site with a fake email server and a fake Gemini, from a fresh clone and without secrets. Use before committing a change to pages, components, forms, the chatbot, API routes, redirects or metadata. Skip for docs-only or tests-only changes.
---

# Verify a change by running the site

Nothing here can reach the company or cost money: email goes to a local stand-in that prints it, and Gemini is a local stand-in too. There is no need for a `.env`.

## 1. Fast checks

```bash
bash scripts/check.sh
```

Installs what is missing, then runs lint, types and the acceptance tests.

## 2. Start the site

Run it in the background and wait for `Ready in`:

```bash
bash scripts/verify/start.sh > /tmp/verify.log 2>&1 &
timeout 120 bash -c 'until grep -q "Ready in" /tmp/verify.log; do sleep 1; done'; tail -5 /tmp/verify.log
```

- The site is on port 3000, the fake SMTP on 5525 and the fake Gemini on 5526. If one is taken, export other numbers first: `export VERIFY_PORT=3190 VERIFY_SMTP_PORT=5535 VERIFY_GEMINI_PORT=5536`.
- It stops at once if the folder has a `.env` file, because Next would fill in the real email password from it. Use a clone or a worktree.
- The first request to each page compiles it and takes several seconds.

## 3. Go through what changed

A page: look at it in a browser, at desktop and phone width.

```bash
google-chrome --headless=new --no-sandbox --disable-gpu --window-size=1400,900 --virtual-time-budget=8000 \
  --screenshot=/tmp/verify.png http://localhost:3000/contact-us
```

Open the screenshot and look at it. On Windows, Chrome is `"/c/Program Files/Google/Chrome/Application/chrome.exe"`, and it wants a Windows path for `--screenshot` (`cygpath -w`) and its own `--user-data-dir`. Headless Chrome does not go below about 500 px wide, so use an interactive browser for the phone width, and for clicking or typing. Sections further down fade in as you scroll, so in a tall screenshot they can look faint.

A form or the chatbot, with curl:

```bash
curl -s -X POST -H 'content-type: application/json' http://localhost:3000/api/estimate \
  -d '{"name":"Ana Test","phone":"941-555-0100","email":"ana@example.test","message":"Two bedrooms"}'

curl -s -X POST -H 'content-type: application/json' http://localhost:3000/api/chat \
  -d '{"messages":[{"role":"user","content":"Please book me tomorrow"}]}'
```

Each email shows up in `/tmp/verify.log` as `EMAIL To: ...` followed by its text. The fake Gemini books a visit when the message contains "book", and answers a fixed sentence otherwise.

An image, or anything in `next.config.ts`, `src/lib/image-*` or `public/`: build and serve the site (`bash scripts/verify/start.sh build`, then `start` instead of the dev server) and ask for every image of every page:

```bash
node scripts/verify/images.ts
```

It must end with `0 problems`. The build writes missing variants to `public/_img`; commit them with the original.

## 4. Try something that should fail

| What | Expected |
| --- | --- |
| The estimate call without `message` | 400, `VALIDATION_ERROR`, and no `EMAIL` line |
| `/roof-painting` | 410 with `x-robots-tag: noindex` |
| `/residential-painting` | 308 to `/` |
| `/no-such-page` | 404 |
| `/_img/nope.jpg-640.webp` | 404 |

If the change touches a form, also check what the customer sees when the email fails: restart with `VERIFY_SMTP_DOWN=1` before the command. The estimate call answers 500, and the form asks the customer to call.

## 5. Report

Show the commands with their output, or the screenshot, and say what you could not check. Read `/tmp/verify.log` too: a page can answer 200 and still log an error.

Stop the site with `kill %1` (or the process id you started).

If the change touches `next.config.ts`, `src/env.ts`, a layout or a dependency, also run the production build: `bash scripts/verify/start.sh build`. Then `bash scripts/verify/start.sh start` serves it.

## What this does not cover

Say so in the report when the change depends on one of these:

- Real delivery through Gmail, and how the email looks in an inbox.
- What the real Gemini answers. The stand-in only proves that the route, the booking tool and the email work together.
- Google reviews: `/api/google-reviews` answers "not configured" here, and the reviews carousel loads its data from featurable.com in the browser.
