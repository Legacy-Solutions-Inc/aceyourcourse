# Executer prompt — 08 Giving or removing a Course asks for a reason

Ticket: `.scratch/ayc-uat-fixes/issues/08-give-course-asks-reason.md` · Blocked by: see ticket · Branch: `fix/uat-round-1` (exists; shared by every UAT fix ticket)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js 15 (App Router, Server Actions), TypeScript and Postgres engineer working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, work test-first, and stop to ask whenever the brief, the spec or the code doesn't settle a decision, or when the code contradicts what this brief says.

GOAL
On the Admin Member page, "Give course" and "Remove course" require a reason, as Grant Access Pass and End access already do. The reason is saved in Staff Activity (UAT V-11).

CONTEXT
- Read first: AGENTS.md, CLAUDE.md, CONTEXT.md (domain terms), the relevant parts of docs/specs/2026-10-29-ayc-v1.md, and the ticket file named at the top.
- Investigated (verify each claim):
  - courseOwnershipInputSchema takes only { userId, courseId } (src/services/admin.schema.ts ~442–445). Compare grantAccessInputSchema (reason: reasonSchema, ~414) and endAccessInputSchema. reasonSchema is a private const at ~362 (REASON_MAX 500, REASON_MISSING "ENTER A REASON · IT’S SAVED IN STAFF ACTIVITY", REASON_TOO_LONG).
  - src/components/admin/users/member-courses.tsx ~90 sends { userId, courseId }, and ~96 shows only a courseId field error.
  - src/services/course-ownership.core.ts records entity "course-ownership": give ~183–191 (action give-course, before null, after { email, courseId, course, since, targetExam }) and remove ~224–232 (action remove-course, after null).
  - End access already keeps its reason only in Staff Activity JSON (access-passes.core.ts ~295). staff_activity.before/after are jsonb, so no migration is needed.
- Decided (planner's call): the reason lives only in Staff Activity. For give, it goes in the after object; for remove, the after becomes { reason } (keep before as is). Don't add a column, and don't show it on the Courses row. Use the same field component, label and messages as the Grant dialog in access-passes.tsx.
- Spec: story 182 (docs/specs/2026-10-29-ayc-v1.md ~403). Append "with a reason that's logged in Staff Activity (added 2026-12-11, UAT V-11)".

SCOPE
- src/services/admin.schema.ts (export reasonSchema or reuse it; add reason to the give and remove inputs), course-ownership.core.ts (record the reason), member-courses.tsx (a reason field in both dialogs, plus its field error), and the server actions that pass the input through.
- Tests: admin.course-ownership.test.ts (~200–217, ~296–311), admin.activity-coverage.test.ts (~688–712; the calls now need a reason), member-courses.test.tsx, admin.schema.test.ts.
- The spec line for story 182.

WHAT TO BUILD
1. Red tests at the seam and the schema, then implement.
2. Then the dialog: a reason textarea in both Give and Remove. Submit is refused client-side and server-side when blank. Show the server's field error.

APPROACH
- Use the test-driven-development skill: write each failing test first, watch it fail for the right reason, then make it pass. Use systematic-debugging if something behaves unexpectedly.
- Seam tests run against BOTH arms (sample and database) where the code has both. Follow the existing test file's pattern. New member.*.test.ts files must join MEMBER_SUITES in vitest.config.ts. New Admin DB suites go wherever vitest.config.ts lists them.
- Follow AGENTS.md for every stack rule. Run the coding-standards skill, then verification-before-completion, before reporting.

ACCEPTANCE CRITERIA (each needs a test)
Happy path:
- Give a Course with reason "Goodwill after video issue". The Member owns it, and the Staff Activity give-course after includes reason "Goodwill after video issue" (both arms).
- Remove a given Course with a reason. Ownership is gone, and Staff Activity remove-course includes the reason.
Sad paths:
- A blank, whitespace-only or 501-character reason is refused with REASON_MISSING or REASON_TOO_LONG. Nothing changes and nothing is recorded.
- An Editor is refused as today, with no rows changed.
- The dialog shows the reason error under the field and keeps the chosen Course.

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
