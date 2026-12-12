# Executer prompt — 04 Saves update the screen at once (Courses & videos, joining the Member App)

Ticket: `.scratch/ayc-uat-fixes/issues/04-saves-update-screen-in-one-trip.md` · Blocked by: see ticket · Branch: `fix/uat-round-1` (exists; shared by every UAT fix ticket)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js 15 (App Router, Server Actions), TypeScript and Postgres engineer working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, work test-first, and stop to ask whenever the brief, the spec or the code doesn't settle a decision, or when the code contradicts what this brief says.

GOAL
After a save, the screen updates straight away, and "Saving…" never outlives the save. UAT in production:
- Admin → Courses & videos: "Add course", "+ Module", "+ Lesson" and "Publish" save, but the button stays on "Saving…" and nothing updates until a manual reload, so editors click twice and create duplicates (V-01, V-02).
- Member App: "Agree and continue" on consent and "Start my countdown" on onboarding don't move on until a reload (M-08).

CONTEXT
- Read first: AGENTS.md, CLAUDE.md, CONTEXT.md (domain terms), the relevant parts of docs/specs/2026-10-29-ayc-v1.md, and the ticket file named at the top.
- Investigated cause (verify each claim):
  - src/services/course-editor.core.ts ~line 439: saveThen returns tags: []. src/lib/admin/action.ts ~line 89 revalidates only result.tags. With nothing revalidated, Next leaves the fresh page out of the action response (skipFlight when !pathWasRevalidated, in next/dist/server/app-render/action-handler.js).
  - The UI then waits on a follow-up router.refresh() or router.push() inside the same useTransition: src/components/admin/courses/course-builder.tsx ~67–76, 93–98, 196–202; course-settings.tsx ~120–132; lesson-editor.tsx ~96–106. "Saving…" is that transition's isPending, so a slow refresh (production functions plus Supabase, roughly 15–20 queries a render, two renders per click) pins it.
  - Products and Reviews work because their saves revalidate CATALOGUE_TAG, so the fresh page arrives inside the action response. useAdminForm also fills the form from the returned value.
  - src/services/plans.core.ts ~115 also returns tags: [], for the one-time Course price on Plans & prices. Treat it the same way.
  - Member App: src/app/app/consent/actions.ts ~58 and src/app/app/(shell)/actions.ts ~67 (addExam) end in redirect(), and Next re-renders the target before answering. addExam already calls revalidatePath and targets the same page.
- Ruled out by the investigation: a swallowed NEXT_REDIRECT (callAdminAction uses unstable_rethrow), middleware redirects, and absolute redirects built from getSiteURL. If you find otherwise, stop and report.

SCOPE
- src/services/course-editor.core.ts (and plans.core.ts for the one-time price): return a real cache tag, or revalidate the Courses Admin and Member App course paths, for every mutating Course save, so pathWasRevalidated is true. If no courses cache tag exists, add one in the same place CATALOGUE_TAG is defined, and use revalidatePath for the Admin courses route and the affected /app/courses routes.
- src/components/admin/courses/course-builder.tsx, course-settings.tsx, lesson-editor.tsx (and lesson-video.tsx only if it has the same pattern): remove the trailing router.refresh() calls that the revalidation makes redundant. Keep router.push() only where it navigates somewhere new (for example, to a newly created Course), and make sure pending can't outlive the action's answer.
- src/app/app/(shell)/actions.ts (addExam) and its form: when the target is the same page, return state instead of redirect(). Keep the consent redirect, but confirm consent-form.tsx shows pending and then navigates, with no extra refresh.
- Their tests, and e2e/admin/courses.spec.ts plus the member-app target-exams/consent specs if needed.

WHAT TO BUILD
1. Reproduce first. In a scratch copy of the repo run pnpm build && pnpm start (sample mode), with Playwright page.route delaying every ?_rsc= GET by 10 s. Show that today "+ Module" stays on "Saving…" for over 10 s. Use that spec as your red test, and keep it in e2e only if it's stable. Otherwise prove the same behaviour in a component test with a router.refresh mock that never resolves.
2. Make every Course save revalidate. Assert in src/lib/admin/action.test.ts and/or the course tests that revalidateTag or revalidatePath is called for each mutating save.
3. Remove the redundant refresh calls, and keep the button disabled while pending, so a double click sends one request.
4. Member App: change addExam to return state on the same page. Verify the consent flow moves on in one trip.
5. Re-run the reproduction: the UI updates within 3 s even with ?_rsc= delayed by 10 s.

APPROACH
- Use the test-driven-development skill: write each failing test first, watch it fail for the right reason, then make it pass. Use systematic-debugging if something behaves unexpectedly.
- Seam tests run against BOTH arms (sample and database) where the code has both. Follow the existing test file's pattern. New member.*.test.ts files must join MEMBER_SUITES in vitest.config.ts. New Admin DB suites go wherever vitest.config.ts lists them.
- Follow AGENTS.md for every stack rule. Run the coding-standards skill, then verification-before-completion, before reporting.

ACCEPTANCE CRITERIA (each needs a test)
Happy path:
- Each Course save updates the Courses screen from the action response alone: create course, edit settings, add/rename/reorder/remove module, add/move/save lesson, publish/unpublish. Test it with router.refresh mocked to never resolve: the new module or lesson appears, and the button returns to its idle label.
- A double click on "+ Module" (or "Add course") while pending results in exactly one save call.
- "Start my countdown" / add exam shows the new Target Exam without a reload. Consent "Agree and continue" lands on its next page.
- The one-time Course price save on Plans & prices updates without a refresh.
Sad paths:
- A refused Course save (for example an empty title, or publish with no ready video) clears "Saving…" and shows the error, and nothing is duplicated.
- A role refusal (an Editor on an Owner-only save, where applicable) clears pending and shows the refusal.
- Consent submitted without both boxes ticked stays on the screen with the error, with no pending spinner stuck.
- addExam with an invalid date shows the field error and keeps the form values.

VERIFICATION
- While working: run single test files with pnpm vitest run <file>.
- Before reporting: pnpm lint && pnpm type:check && pnpm test
- DB-arm suites run locally on the repo's PGlite harness (pinned PGlite 0.3.15). It serves ONE test file per vitest run, so run db suites one file per run. If port 54399 is taken by another session, use 54397. If a DB-arm suite you didn't touch fails, check whether it also fails on HEAD (git stash or a git archive copy) before blaming your change, and say so in the report.
- Don't run pnpm build or e2e in this working tree while dev servers are on :3000 or :3001 (check with lsof -i :3000 -i :3001): a build here breaks them. For build or e2e, copy the repo to a scratch folder (cp -cR node_modules for Turbopack, with no leftover coverage/ or .next output in the copy) and run there. e2e defaults to in-memory sample data. Never run e2e against the hosted project.
- If type:check fails on stale .next/types after a route change, run pnpm exec next typegen.
- Run e2e for admin courses and the member-app joining specs in the scratch copy, on pnpm build && pnpm start as well as dev if time allows. Report both.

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
