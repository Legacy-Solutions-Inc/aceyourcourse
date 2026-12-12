# Executer prompt — 03 The Member App switch is read fresh, never from the cache

Ticket: `.scratch/ayc-uat-fixes/issues/03-member-app-switch-read-fresh.md` · Blocked by: see ticket · Branch: `fix/uat-round-1` (exists; shared by every UAT fix ticket)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js 15 (App Router, Server Actions), TypeScript and Postgres engineer working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, work test-first, and stop to ask whenever the brief, the spec or the code doesn't settle a decision, or when the code contradicts what this brief says.

GOAL
The MEMBER_APP_LIVE switch must take effect on the next request after it changes, everywhere, without anyone saving Settings. Today it's cached together with the Website settings. So after it was turned on and the site redeployed, the Website kept hiding its Member App buttons for a while. The Admin's "Not authorised" screen still offers "Go to the website" instead of "Go to the member app" (UAT A-04).

CONTEXT
- Read first: AGENTS.md, CLAUDE.md, CONTEXT.md (domain terms), the relevant parts of docs/specs/2026-10-29-ayc-v1.md, and the ticket file named at the top.
- Cause (investigated; verify it):
  - src/services/catalogue.rules.ts ~line 348: getWebsiteSettings returns { ...settings, memberAppLive: memberAppLive() } INSIDE the catalogue read.
  - src/services/catalogue.ts ~lines 115–152 wraps those reads in unstable_cache, keyed [catalogue, "getWebsiteSettings", "database"]. dataVersion() never changes in production, and only a Settings save revalidates the cache, so the env value is frozen in the Data Cache.
  - listFaqs (catalogue.rules.ts ~line 332) reads memberAppLive() inside the cache in the same way, for the FAQ group titles and the requiresMemberApp filter.
- memberAppLive() is in catalogue.rules.ts line 45 (serverEnv.MEMBER_APP_LIVE === "true").
- Consumers include src/app/admin/denied/page.tsx (~65, 88–96), the Website pages and components that take settings.memberAppLive, and src/lib/member-app/gate.ts. The gate already reads it directly; confirm that.
- Contract tests: test/catalogue-contract.ts (~374–384) and src/services/catalogue.cache.test.ts, catalogue.cache.db.test.ts.

SCOPE
- src/services/catalogue.ts and/or src/services/catalogue.rules.ts: move the memberAppLive read outside the cached functions. For example, the exported getWebsiteSettings becomes async () => ({ ...(await cachedSettings()), memberAppLive: memberAppLive() }), and the FAQ list takes appLive as a parameter computed outside the cache, or filters after the cached read.
- The tests named above, plus src/app/admin/denied/page.test.tsx.
- Don't change any component's props or copy.

WHAT TO BUILD
1. Find every read of memberAppLive() (grep the whole src). List which run inside unstable_cache or "use cache". Move each one out, so the cached data never contains the switch.
2. Keep the public shape of getWebsiteSettings() and listFaqs() the same for their callers.
3. Add a test that proves the switch isn't cached: warm the cache with the switch off, flip the env stub to on, then call again. The answer is on with no revalidation. Then do the reverse.

APPROACH
- Use the test-driven-development skill: write each failing test first, watch it fail for the right reason, then make it pass. Use systematic-debugging if something behaves unexpectedly.
- Seam tests run against BOTH arms (sample and database) where the code has both. Follow the existing test file's pattern. New member.*.test.ts files must join MEMBER_SUITES in vitest.config.ts. New Admin DB suites go wherever vitest.config.ts lists them.
- Follow AGENTS.md for every stack rule. Run the coding-standards skill, then verification-before-completion, before reporting.

ACCEPTANCE CRITERIA (each needs a test)
Happy path:
- With MEMBER_APP_LIVE="true", getWebsiteSettings().memberAppLive is true, and the FAQ list includes requiresMemberApp FAQs with the app group titles.
- The 403 screen for a non-Staff User shows "Go to the member app" when the switch is on.
Sad paths:
- Cache warmed with the switch "false", then the env flips to "true": the next getWebsiteSettings() and listFaqs() reflect "true" without any revalidateTag or Settings save. Then flip back to "false", and it reflects "false".
- MEMBER_APP_LIVE unset: memberAppLive is false, and the 403 screen shows "Go to the website".
- The cached catalogue data itself (whatever unstable_cache stores) contains no memberAppLive field. Assert on the cached function's return value.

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
