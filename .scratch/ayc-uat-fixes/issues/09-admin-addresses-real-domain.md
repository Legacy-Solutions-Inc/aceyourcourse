# 09 — Admin page addresses use the real site domain

**From UAT:** A-17, A-26, A-36 (the Admin shows "aceyourcourse.ph/…" for page addresses and FAQ links).

**What to build:** Every PAGE ADDRESS and link preview in the Admin uses the site's real host, taken from `getSiteURL()` (www.aceyourcourse.com in production, localhost in dev), instead of the hard-coded `aceyourcourse.ph`. This covers Exam pages, Site pages (Home, Products, Reviews, About, FAQ), Products and FAQ deep links.

**Blocked by:** None.

**Status:** done

- [ ] No "aceyourcourse.ph" remains in non-test, non-sample source
- [ ] Addresses show the host without the scheme or a trailing slash, e.g. "www.aceyourcourse.com/exams/ce"
- [ ] Sad path: with NEXT_PUBLIC_SITE_URL unset, the address falls back the way getSiteURL does (the Vercel URL, then localhost), with no crash

## Comments

**Run if-ayc-uat-fixes-20261212071931** — lean mode

Every page address and link preview in the Admin now shows the site's real host, taken from getSiteURL(), instead of the hard-coded aceyourcourse.ph. A new helper, siteAddress(path) in src/lib/get-site-url.ts, returns the host plus path with no scheme or trailing slash. It is used for Exam pages (including the hint in the Add exam form), Site pages, the Product editor and FAQ deep links. Unit tests and two e2e specs were updated to match.

**Acceptance criteria**

- ✅ proven — No "aceyourcourse.ph" remains in non-test, non-sample source: src/env-names.test.ts > the site's domain > is never hard-coded as the old one outside tests and sample data. I checked it fails when the domain is put back in faq-list.ts. A grep of src finds only the two sample staff emails in src/services/mock/staff.ts.
- ✅ proven — Addresses show the host without the scheme or a trailing slash, e.g. "www.aceyourcourse.com/exams/ce": src/lib/get-site-url.test.ts covers the helper: host and path, bare host for Home, trailing slashes and no scheme. With the production URL set: exam-pages-view.test.ts and exam-manage.test.tsx (Exam pages), site-page-seo.test.ts (Home, About, Products, Reviews, FAQ), faq-list.test.ts and faq-editor.test.tsx (FAQ deep links), product-editor.test.tsx and product-panel.test.tsx (Products), and exam-pages/page.test.tsx (address field and search preview).
- ✅ proven — Sad path: with NEXT_PUBLIC_SITE_URL unset, the address falls back the way getSiteURL does (the Vercel URL, then localhost), with no crash: src/lib/get-site-url.test.ts > 'uses the Vercel URL when the site URL is unset' and 'uses localhost when both are unset' (localhost:3000/exams/ce, and localhost:3000 for Home, with no double slash).

**Decisions I made**

- Put siteAddress(path) in src/lib/get-site-url.ts, next to getSiteURL().
- Home now shows the bare host (www.aceyourcourse.com) instead of a trailing slash, as the ticket and prompt ask.
- The helper strips the scheme and slashes as text rather than using new URL(), so an unusual host value cannot make it throw.
- The 'no scheme' site URL case is tested with localhost:4000, because src/env.ts already rejects a value like www.aceyourcourse.com with no scheme at startup. I left that validation as it is. The Vercel URL test also covers a host with no scheme.
- Added a guard test to src/env-names.test.ts that fails if aceyourcourse.ph returns to src outside tests and src/services/mock. The sample staff emails there are unchanged.
- Updated e2e/admin/faqs.spec.ts and e2e/admin/product-editor.spec.ts, which expected the old domain. They now use the host of the server under test.

**Review**: core

**Gates**: lint ✅, type-check ✅, test-coverage ✅, build ✅
