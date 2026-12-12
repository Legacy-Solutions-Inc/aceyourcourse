# Executer prompt — 05 Coming Soon hides a Product's price and figures but keeps them

Ticket: `.scratch/ayc-uat-fixes/issues/05-coming-soon-keeps-data.md` · Blocked by: see ticket · Branch: `fix/uat-round-1` (exists; shared by every UAT fix ticket)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js 15 (App Router, Server Actions), TypeScript and Postgres engineer working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, work test-first, and stop to ask whenever the brief, the spec or the code doesn't settle a decision, or when the code contradicts what this brief says.

GOAL
Coming Soon becomes display-only. Today, saving a Product with Coming Soon on wipes its price (from and up to), variations, Listings and Shopee figures (rating, number of ratings, units sold). Switching Coming Soon off can't bring them back (UAT A-19). Keep the stored values, and hide them on the Website while the Product is Coming Soon.

CONTEXT
- Read first: AGENTS.md, CLAUDE.md, CONTEXT.md (domain terms), the relevant parts of docs/specs/2026-10-29-ayc-v1.md, and the ticket file named at the top.
- Investigated cause (verify each claim):
  - The editor only hides the fields (src/components/admin/products/product-editor.tsx ~368, 394).
  - The values are dropped in src/services/admin.schema.ts toProductInput: ~692 hasFigures = !comingSoon && …; ~694 Listings skipped; ~713–714 priceFrom/priceTo null when comingSoon; ~715 variations []; ~721 shopee null.
  - The domain schema then forbids keeping them: src/services/catalogue.schema.ts ~228–236 ("a Coming Soon Product has no price / … no Shopee figures"). Every save validates the whole catalogue against it (src/services/mock/admin/write.ts ~24, and the db arm's equivalent).
  - The DB has only products_shopee_figures_all_or_none, and nothing forces nulls for Coming Soon, so no migration is needed.
- The Website already filters by state in several places: src/lib/catalogue/price.ts ~17, json-ld.ts ~18, store-links.ts ~41, exam-stats.ts ~18, components/website/reviews/ratings-table.tsx ~17, catalogue.rules.ts ~220. Check every other place that reads price, variations, Listings or shopee, including best-sellers.ts (figuresAsOf, soldBarPercent), filters and sort, sitemap, llms.txt, the Exam page compare table, product cards, coming-soon-row, and the Admin product list.
- Spec: docs/specs/2026-10-29-ayc-v1.md ~497–501 (the display intent) and ~766 ("A Coming Soon Product has no price, variations, Listings or Shopee figures"). Story 20 says Coming Soon Products are left out of counts, sorting, the price filter and the ratings table.

SCOPE
- src/services/admin.schema.ts (toProductInput and its checks), src/services/catalogue.schema.ts (remove the Coming Soon must-be-empty rules; keep "a Live Product needs a price"), and every Website reader that would otherwise show or count Coming Soon data.
- docs/specs/2026-10-29-ayc-v1.md line ~766: reword it to say a Coming Soon Product SHOWS no price, variations, Listings or Shopee figures, and that they're kept for when it goes Live (add "(changed 2026-12-11, UAT A-19)").
- Tests: admin.products.test.ts, admin.schema.test.ts, catalogue.schema.test.ts, product-editor.test.tsx, and the Website helper tests you touch.

WHAT TO BUILD
1. Write the red test at the Admin seam: save a Live Product with price, variations, a Listing and figures; save it again with Coming Soon on; then save with Coming Soon off. All values are unchanged.
2. Stop nulling them in toProductInput, and relax catalogue.schema accordingly.
3. Audit every Website reader. Add a test for each one that would leak Coming Soon data: price, the price filter, sort, counts, ratings table, best sellers, JSON-LD, store links, the compare table, llms.txt and the sitemap entry.
4. Update the spec line.

APPROACH
- Use the test-driven-development skill: write each failing test first, watch it fail for the right reason, then make it pass. Use systematic-debugging if something behaves unexpectedly.
- Seam tests run against BOTH arms (sample and database) where the code has both. Follow the existing test file's pattern. New member.*.test.ts files must join MEMBER_SUITES in vitest.config.ts. New Admin DB suites go wherever vitest.config.ts lists them.
- Follow AGENTS.md for every stack rule. Run the coding-standards skill, then verification-before-completion, before reporting.

ACCEPTANCE CRITERIA (each needs a test)
Happy path:
- Coming Soon on → save → off → save keeps price from and up to, variations, Listings and Shopee figures exactly (both arms).
- A new Product created as Coming Soon with no price, variations or figures saves.
Sad paths:
- Switching Coming Soon OFF on a Product with no price is refused with the existing "price needed" error, and nothing is saved.
- A Coming Soon Product that has a stored price and figures: the Website shows no price, figures or store-link buttons for it, and leaves it out of the Products count, sorting, the price filter, the ratings table, best sellers, JSON-LD offers, exam stats and the compare table.
- The rule that Shopee figures are all-or-none still applies whether or not the Product is Coming Soon.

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
