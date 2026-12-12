# Executer prompt — 10 Small display fixes

Ticket: `.scratch/ayc-uat-fixes/issues/10-small-display-fixes.md` · Blocked by: see ticket · Branch: `fix/uat-round-1` (exists; shared by every UAT fix ticket)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js 15 (App Router, Server Actions), TypeScript and Postgres engineer working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, work test-first, and stop to ask whenever the brief, the spec or the code doesn't settle a decision, or when the code contradicts what this brief says.

GOAL
Fix five small display problems from UAT: the announcement bar flashes on reload (W-09); "1 ratings" (A-18); "Buyers have left star ratings" on a Product with none (W-26); "Sign in" wraps onto two lines at about 900px (M-07); the pinned-Reviews counter doesn't match the pin switches (A-34).

CONTEXT
- Read first: AGENTS.md, CLAUDE.md, CONTEXT.md (domain terms), the relevant parts of docs/specs/2026-10-29-ayc-v1.md, and the ticket file named at the top.
1. Announcement bar (W-09):
   - src/components/website/announcement-bar.tsx: the server snapshot readDismissedIdOnServer returns null (~37), so SSR and the first hydration render the bar (~64). useSyncExternalStore (~54–58) then reads localStorage and hides it.
   - The key is "ayc.announcement.dismissed".
   - NO COOKIE: the published Privacy Policy says the Website sets no cookies and names this localStorage key (src/content/legal/privacy.ts ~72–73). Story 45 rules out a cookie banner.
   - Decided approach: put data-announcement-id={id} on the bar. Render a nonce'd inline <script> before the bar, getting the nonce the way src/components/website/json-ld.tsx ~7 does (headers().get("x-nonce")). The script reads the key inside try/catch and, when it matches, sets an attribute on <html> or injects a <style> that hides that id before paint. Add suppressHydrationWarning on <html> in src/app/layout.tsx only if the attribute approach needs it. Keep the CSP intact (src/lib/csp.ts), with no unsafe-inline.
2. Plurals (A-18):
   - Places that always print the plural: src/app/(website)/products/[slug]/page.tsx ~187; src/components/website/product-reviews.tsx ~34; src/content/reviews-page.ts ~32 (used at ratings-table.tsx ~89) and ~22; src/content/home.ts ~204, ~233, ~297; src/components/website/site-footer.tsx ~194; src/components/website/home/best-sellers.tsx ~104 (sr-only).
   - The same local plural() is copied in about.ts ~70, exam-pages.ts ~132, member-app/dashboard-view.ts ~19, lib/admin/users-view.ts ~69, content-import-view.ts ~51, catalogue-seed/seed.ts ~74 and db/check.ts ~255.
   - Decided: one shared helper beside formatCount in src/lib/catalogue/figures.ts (or src/lib/plural.ts). Use it in every place above, and replace the copies.
3. No ratings (W-26):
   - The copy is at src/content/website.ts ~71. It's chosen in product-reviews.tsx ~47, in the else branch of reviews.length > 0, which never checks product.shopee.
   - The Exam page has the same problem: src/content/exam-pages.ts ~208, rendered at components/website/exam/exam-reviews.tsx ~86–89.
   - Decided copy for no ratings: "No reviews yet. Bought it? Leave one on the store you ordered from." Show it when !product.shopee || product.shopee.ratingCount === 0, and on the Exam page when stats.averageRating === null.
4. Sign in wrap (M-07):
   - --breakpoint-wide is 47.5rem, i.e. 760px (src/app/globals.css ~158).
   - The desktop Sign in link (src/components/website/site-nav.tsx ~58–63) has no whitespace-nowrap, and its wrapper (~57) can shrink.
   - Decided: whitespace-nowrap on both Member App links (~60, ~66) and shrink-0 on the wrapper (~57). If the header row then overflows anywhere from 760–1024px, show the Member App buttons from lg up and keep the mobile Sign in below lg. Don't move the 760px breakpoint.
5. Pinned counter (A-34):
   - By design, the counter counts only pins whose Product is Live and shown on the website (src/services/mock/admin/reviews.ts ~127–130, and the db arm's equivalent; admin.reviews.test.ts ~204–213 expects 7 with 9 pins). But each switch shows review.homePin !== null (src/components/admin/reviews/review-list.tsx ~222).
   - Decided: keep "N of 9 pinned on Home". When some pinned Reviews are on hidden or Coming Soon Products, add "+M pinned on hidden Products". Show a small "NOT ON HOME" hint on those rows. The seam returns both numbers.

SCOPE
Only the files named above, plus their tests (announcement-bar test, a figures/plural test, product-reviews and exam-reviews tests, the site-nav test, admin.reviews.test.ts, review-list tests). An e2e check for the announcement bar (dismiss, reload, assert never visible) in e2e/home.spec.ts or website-shell.spec.ts is welcome, but runs only in a scratch copy.

WHAT TO BUILD
Do the five parts in order, each red-green on its own. Don't change the 400-character FAQ rule, the announcement's storage key, or any spec-defined copy beyond the no-ratings line.

APPROACH
- Use the test-driven-development skill: write each failing test first, watch it fail for the right reason, then make it pass. Use systematic-debugging if something behaves unexpectedly.
- Seam tests run against BOTH arms (sample and database) where the code has both. Follow the existing test file's pattern. New member.*.test.ts files must join MEMBER_SUITES in vitest.config.ts. New Admin DB suites go wherever vitest.config.ts lists them.
- Follow AGENTS.md for every stack rule. Run the coding-standards skill, then verification-before-completion, before reporting.

ACCEPTANCE CRITERIA (each needs a test)
Happy paths:
- After dismissing the announcement, a reload never shows the bar, not even for one frame. In e2e, the bar locator is never visible from navigation start, checked with a paint-time assertion or the absence of the element in the first screenshot.
- 1 → "1 rating", 2 → "2 ratings", and the same for every count the helper covers (reviews, sold, ratings) on the Product page, product reviews, the ratings table, home, footer and best sellers.
- A Product with Shopee figures but no written Reviews keeps the current "Buyers have left star ratings" line.
- At widths 760, 900 and 1024px, "Sign in" is on one line and the header doesn't overflow.
- With 9 pins, 2 of them on a hidden Product: "7 of 9 pinned on Home · +2 pinned on hidden Products", and those 2 rows show "NOT ON HOME".
Sad paths:
- localStorage throws (privacy mode): the bar shows normally and no error reaches the console.
- A new announcement id (text changed) shows again even though an older id was dismissed.
- 0 ratings → the no-ratings line on Product and Exam pages, never "Buyers have left star ratings".
- Count 0 → "0 ratings".
- No hidden pins → no "+M" text and no "NOT ON HOME" hints.
- The CSP still has no 'unsafe-inline' for scripts.

VERIFICATION
- While working: run single test files with pnpm vitest run <file>.
- Before reporting: pnpm lint && pnpm type:check && pnpm test
- DB-arm suites run locally on the repo's PGlite harness (pinned PGlite 0.3.15). It serves ONE test file per vitest run, so run db suites one file per run. If port 54399 is taken by another session, use 54397. If a DB-arm suite you didn't touch fails, check whether it also fails on HEAD (git stash or a git archive copy) before blaming your change, and say so in the report.
- Don't run pnpm build or e2e in this working tree while dev servers are on :3000 or :3001 (check with lsof -i :3000 -i :3001): a build here breaks them. For build or e2e, copy the repo to a scratch folder (cp -cR node_modules for Turbopack, with no leftover coverage/ or .next output in the copy) and run there. e2e defaults to in-memory sample data. Never run e2e against the hosted project.
- If type:check fails on stale .next/types after a route change, run pnpm exec next typegen.

GUARDRAILS
- DO NOT COMMIT, push, or open a PR. Leave the changes uncommitted on the existing branch fix/uat-round-1. Other sessions may share this working tree, so touch only the files this ticket needs, and never revert changes you didn't make.
- Never connect to the hosted Supabase project, never apply or push migrations, and never run a seed or reset against it.
- Never call or open the VdoCipher, PayMongo or Vercel APIs or dashboards.
- Never print .env or any secret. Read only variable names.
- Every acceptance criterion below, happy AND sad path, needs a test that fails without your change (or, for an unchanged behaviour, a test that pins it).

REPORT BACK
- Files changed or added, with a one-line summary each.
- Each acceptance criterion (happy and sad), with the test that covers it.
- The exact commands you ran and their pass/fail counts, including pre-existing failures that also fail on HEAD.
- Any spec text you updated, quoted.
- Anything you noticed but left out of scope.
```
