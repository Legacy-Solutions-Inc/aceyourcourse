# Executer prompt — 07 Adding a Target Exam back saves the date in the form

Ticket: `.scratch/ayc-uat-fixes/issues/07-readded-exam-keeps-form-date.md` · Blocked by: see ticket · Branch: `fix/uat-round-1` (exists; shared by every UAT fix ticket)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js 15 (App Router, Server Actions), TypeScript and Postgres engineer working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, work test-first, and stop to ask whenever the brief, the spec or the code doesn't settle a decision, or when the code contradicts what this brief says.

GOAL
When a Member adds back a Target Exam they removed earlier, the Exam Date they submit is the one saved, exactly as for a new Target Exam. Today the form pre-fills the Official Exam Date, but the Member's OLD date is saved (UAT M-13).

CONTEXT
- Read first: AGENTS.md, CLAUDE.md, CONTEXT.md (domain terms), the relevant parts of docs/specs/2026-10-29-ayc-v1.md, and the ticket file named at the top.
- Investigated cause (verify it): src/services/member.rules.ts ~180–193:
    // A removed one comes back with its own date; the date sent matters only when it would otherwise have none.
    const restoredWithDate = existing && (existing.memberExamDate !== null || exam.officialExamDate !== null);
    let memberExamDate = existing?.memberExamDate ?? null;
  Both arms share it (member.db.ts ~1762, member.mock.ts ~178). The form pre-fills the Official date (src/components/member-app/exam-form.tsx ~32, 42).
- An existing test pins the old behaviour on purpose: src/services/member.target-exams.test.ts ~363–388 sends "2027-12-12" and expects "2027-02-08". Rewrite it to the new rule.
- Spec: 133g promises only "get its progress back if I add it again", and ~1113 says "Its progress and Access Pass stay, and adding it back restores them". Neither keeps the date. Story 87: a Member who hasn't changed the date follows the Official date.
- Decided rule (planner's call): on a restore with a submitted date, use the same logic as a new Target Exam. If the date equals the Official Exam Date, store null (follow Official); otherwise store it as the Member's own date. Keep existing.memberExamDate ONLY when no date is submitted (for example grantedTargetExam, when an Access Pass grant re-adds the Exam). That path's behaviour is unchanged.

SCOPE
- src/services/member.rules.ts (the add/restore Target Exam logic) and its docstrings, plus src/app/app/(shell)/add-exam/page.tsx's docstring (~17–19) if it describes the old rule.
- Tests: member.target-exams.test.ts (rewrite ~363), target-exam-forms.test.tsx, and admin.access-passes.test.ts ~245–251 (the grant path stays unchanged; pin it).

WHAT TO BUILD
1. Rewrite the existing test to the new rule (red), then change member.rules.ts.
2. Add a test for each case below in both arms.

APPROACH
- Use the test-driven-development skill: write each failing test first, watch it fail for the right reason, then make it pass. Use systematic-debugging if something behaves unexpectedly.
- Seam tests run against BOTH arms (sample and database) where the code has both. Follow the existing test file's pattern. New member.*.test.ts files must join MEMBER_SUITES in vitest.config.ts. New Admin DB suites go wherever vitest.config.ts lists them.
- Follow AGENTS.md for every stack rule. Run the coding-standards skill, then verification-before-completion, before reporting.

ACCEPTANCE CRITERIA (each needs a test)
Happy path:
- Remove a Target Exam that had its own date, then re-add it submitting the Official date. memberExamDate is null, and the countdown uses the Official date.
- Re-add submitting a different valid date. That date is saved.
- After re-adding, the Exam's progress (card marks, quiz attempts, lesson progress) and Access Pass are still there.
Sad paths:
- Re-add with an invalid date (bad format, or before today if new Target Exams refuse that) is refused with the same field error as a new Target Exam, and nothing changes.
- An Access Pass grant that re-adds a removed Exam (no date submitted) keeps the stored memberExamDate, as before.
- Adding a brand-new Target Exam behaves exactly as before.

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
