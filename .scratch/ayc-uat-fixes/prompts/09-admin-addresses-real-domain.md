# Executer prompt — 09 Admin page addresses use the real site domain

Ticket: `.scratch/ayc-uat-fixes/issues/09-admin-addresses-real-domain.md` · Blocked by: see ticket · Branch: `fix/uat-round-1` (exists; shared by every UAT fix ticket)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js 15 (App Router, Server Actions), TypeScript and Postgres engineer working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, work test-first, and stop to ask whenever the brief, the spec or the code doesn't settle a decision, or when the code contradicts what this brief says.

GOAL
Every page address and link preview in the Admin shows the real site host, www.aceyourcourse.com in production. Today "aceyourcourse.ph" is hard-coded (UAT A-17, A-26, A-36).

CONTEXT
- Read first: AGENTS.md, CLAUDE.md, CONTEXT.md (domain terms), the relevant parts of docs/specs/2026-10-29-ayc-v1.md, and the ticket file named at the top.
- Hard-coded places (verify, and grep for others):
  - src/lib/admin/exam-pages-view.ts ~117–118 (examPageAddress)
  - src/lib/admin/faq-list.ts ~72–73 (faqAddress)
  - src/lib/catalogue/site-page-seo.ts ~39–41 (Site page address)
  - src/components/admin/products/product-editor.tsx ~439 ("PAGE ADDRESS · aceyourcourse.ph…")
  - the comment in src/components/admin/exam-pages/exam-seo-editor.tsx ~79
- src/lib/get-site-url.ts getSiteURL() returns NEXT_PUBLIC_SITE_URL, then NEXT_PUBLIC_VERCEL_URL, then http://localhost:3000/, with a scheme and trailing slash. It reads NEXT_PUBLIC_ vars through @/env, so it also works in client components.
- Leave sample data alone (src/services/mock/staff.ts emails, and test fixtures that use @aceyourcourse.ph sample emails). Those are sample identities, not addresses.

SCOPE
- Add one small pure helper, e.g. siteAddress(path) in src/lib/get-site-url.ts or beside it. It returns the host plus path with no scheme and no trailing slash (for example "www.aceyourcourse.com/exams/ce", and the bare host for Home). Use it in the four places above.
- Tests: exam-pages-view.test.ts, faq-list.test.ts, site-page-seo.test.ts, product-editor.test.tsx, site-page-seo-editor.test.tsx, plus a test for the helper. Update any expectation that hard-codes ".ph" addresses.

WHAT TO BUILD
1. A red test for the helper, then for each address function.
2. Replace the hard-coded host. Grep to confirm no "aceyourcourse.ph" is left outside tests and sample data.

APPROACH
- Use the test-driven-development skill: write each failing test first, watch it fail for the right reason, then make it pass. Use systematic-debugging if something behaves unexpectedly.
- Seam tests run against BOTH arms (sample and database) where the code has both. Follow the existing test file's pattern. New member.*.test.ts files must join MEMBER_SUITES in vitest.config.ts. New Admin DB suites go wherever vitest.config.ts lists them.
- Follow AGENTS.md for every stack rule. Run the coding-standards skill, then verification-before-completion, before reporting.

ACCEPTANCE CRITERIA (each needs a test)
Happy path:
- With NEXT_PUBLIC_SITE_URL=https://www.aceyourcourse.com, the Exam page address for CE is "www.aceyourcourse.com/exams/ce", the FAQ link is "www.aceyourcourse.com/faq#faq-<slug>", the Home address is "www.aceyourcourse.com", and the Product editor shows "www.aceyourcourse.com/products/<slug>".
Sad paths:
- NEXT_PUBLIC_SITE_URL unset but NEXT_PUBLIC_VERCEL_URL set: the Vercel host is used.
- Both unset: "localhost:3000/…", with no crash and no double slash.
- A site URL with a trailing slash, or without a scheme, still gives a clean address.
- grep -rn "aceyourcourse\.ph" src, excluding *.test.* and sample/mock data, returns nothing.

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
