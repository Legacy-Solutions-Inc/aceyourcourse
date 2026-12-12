# Executer prompt — 12 Run the server functions in Singapore

Ticket: `.scratch/ayc-uat-fixes/issues/12-functions-in-singapore.md` · Blocked by: see ticket · Branch: `fix/uat-round-1` (exists; shared by every UAT fix ticket)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js 15 (App Router, Server Actions), TypeScript and Postgres engineer working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, work test-first, and stop to ask whenever the brief, the spec or the code doesn't settle a decision, or when the code contradicts what this brief says.

GOAL
Every Vercel function runs in Singapore (sin1), next to the Supabase project, so the Admin and Member App stop paying a round trip to the US East region on every database call. Production responses currently come from both sin1 and iad1.

CONTEXT
- Read first: AGENTS.md, CLAUDE.md, CONTEXT.md (domain terms), the relevant parts of docs/specs/2026-10-29-ayc-v1.md, and the ticket file named at the top.
- vercel.json currently holds only the crons (/api/paymongo/expiry-sweep and /api/reviewer-pdfs/cron at "0 18 * * *").
- The user has confirmed the Supabase project's region is Southeast Asia (Singapore). Don't change anything if this brief arrives without that confirmation in the ticket file.
- Vercel docs: the top-level "regions" array in vercel.json sets the default function region for the project.

SCOPE
- vercel.json only: add "regions": ["sin1"]. Leave the crons unchanged.
- If any test reads vercel.json (grep for vercel.json in src, test and e2e), keep it passing, and add a small test pinning the region if such a test file exists.

WHAT TO BUILD
1. Add the regions key.
2. Validate the JSON and run the tests that read it.

APPROACH
- Use the test-driven-development skill: write each failing test first, watch it fail for the right reason, then make it pass. Use systematic-debugging if something behaves unexpectedly.
- Seam tests run against BOTH arms (sample and database) where the code has both. Follow the existing test file's pattern. New member.*.test.ts files must join MEMBER_SUITES in vitest.config.ts. New Admin DB suites go wherever vitest.config.ts lists them.
- Follow AGENTS.md for every stack rule. Run the coding-standards skill, then verification-before-completion, before reporting.

ACCEPTANCE CRITERIA (each needs a test)
Happy path:
- vercel.json parses, has "regions": ["sin1"], and the crons array is byte-for-byte unchanged in meaning.
Sad paths:
- No other file changes.
- If a test reads vercel.json and asserts its keys, it still passes (or is updated to include regions, and only that).

VERIFICATION
- While working: run single test files with pnpm vitest run <file>.
- Before reporting: pnpm lint && pnpm type:check && pnpm test
- DB-arm suites run locally on the repo's PGlite harness (pinned PGlite 0.3.15). It serves ONE test file per vitest run, so run db suites one file per run. If port 54399 is taken by another session, use 54397. If a DB-arm suite you didn't touch fails, check whether it also fails on HEAD (git stash or a git archive copy) before blaming your change, and say so in the report.
- Don't run pnpm build or e2e in this working tree while dev servers are on :3000 or :3001 (check with lsof -i :3000 -i :3001): a build here breaks them. For build or e2e, copy the repo to a scratch folder (cp -cR node_modules for Turbopack, with no leftover coverage/ or .next output in the copy) and run there. e2e defaults to in-memory sample data. Never run e2e against the hosted project.
- If type:check fails on stale .next/types after a route change, run pnpm exec next typegen.
- This ticket changes only config, so pnpm lint && pnpm type:check && pnpm test is enough. No build is needed.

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
