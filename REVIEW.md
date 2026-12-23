# Review instructions

Failure in this repo means a customer's request never reaches the company, a customer is sent to a wrong phone or email, their data leaks, or a page drops out of Google. That's always Important.

- A claim about behavior needs a file and a line as evidence.
- If a bug is part of a pattern, say so, so every case gets fixed.
- When `/api/estimate`, `/api/chat` or `src/server/email.ts` changes, check that a failed email still answers an error, that the form shows it, and that every value a customer types goes through `escapeHtml`. The email is the only copy of the lead.
- When an API route takes a URL, an address or a recipient from the request, treat it as an open door until the code limits it. `/api/photo-proxy` has no limit today: don't accept anything new that copies it.
- When the phone, the email, the hours or the review count changes, check the places that type it by hand: `siteConfig.ts`, the components, `email.ts` and the prompt in `/api/chat`.
- When a page is added, renamed or removed, check its canonical, `indexedRoutes`, the menus, and a redirect or a 410 for the old address.
- When `doc/infor_services/` or `doc/info-areas/` changes, check that the page still shows every section: the parser skips what it doesn't recognize without an error.
- Flag copy, prices, warranties or service claims that don't come from the client.
- Skip `package-lock.json`, `.agents/`, `.continue/`, `.atl/`, `doc/codex-skills/`, and anything CI already checks (lint, format, types, tests, build).
- Style and naming are a Nit. Report five of those at most.
