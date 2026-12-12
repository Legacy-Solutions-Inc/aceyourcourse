# 09 — Admin page addresses use the real site domain

**From UAT:** A-17, A-26, A-36 (the Admin shows "aceyourcourse.ph/…" for page addresses and FAQ links).

**What to build:** Every PAGE ADDRESS and link preview in the Admin uses the site's real host, taken from `getSiteURL()` (www.aceyourcourse.com in production, localhost in dev), instead of the hard-coded `aceyourcourse.ph`. This covers Exam pages, Site pages (Home, Products, Reviews, About, FAQ), Products and FAQ deep links.

**Blocked by:** None.

**Status:** ready-for-agent

- [ ] No "aceyourcourse.ph" remains in non-test, non-sample source
- [ ] Addresses show the host without the scheme or a trailing slash, e.g. "www.aceyourcourse.com/exams/ce"
- [ ] Sad path: with NEXT_PUBLIC_SITE_URL unset, the address falls back the way getSiteURL does (the Vercel URL, then localhost), with no crash
