# Executer prompt — 02 Owners can see refused Admin sign-ins

Ticket: `.scratch/ayc-uat-fixes/issues/02-refused-sign-ins-list.md` · Blocked by: none · Branch: `fix/uat-round-1` off `main` (shared by both UAT fix tickets)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js, TypeScript and Postgres engineer working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, work test-first, and stop to ask whenever the brief, the spec or the code doesn't settle a decision.

GOAL
Owners can see refused Admin sign-ins. When someone who isn't Staff, or whose Invite expired, tries the Admin, the 403 screen says "This attempt was logged". The attempt IS saved, but no screen shows it, so a UAT tester found nothing in Settings → Activity. Add a read-only "Refused sign-ins" tab to the Staff Activity screen, for Owners only.

CONTEXT
- Spec: docs/specs/2026-10-29-ayc-v1.md
  - story 53 ("failed Admin sign-in attempts recorded, so that I can spot misuse")
  - the Phase 2 note near line 692 ("There's no list of denied attempts until Phase 4")
  - Out of Scope near line 1978 ("Admin screens for Staff Activity or denied sign-ins (Phase 4)"). Phase 4 ticket 15 built Staff Activity only. This ticket delivers the missing half.
- Read first: AGENTS.md, CLAUDE.md, CONTEXT.md (Staff, Staff Role, Staff Activity, Invite), .scratch/ayc-admin/CONVENTIONS.md.
- What already exists:
  - Table denied_sign_ins in src/lib/db/schema.ts: id uuid, seq bigint identity, email, reason (enum "not-staff" | "invite-expired"), at. It has an index on (email, at). RLS is on. NO MIGRATION is needed: page on `seq`, as Staff Activity does. If you believe an index on seq is needed for paging, stop and ask; don't add a migration on your own.
  - Recording:
    - src/lib/admin/guard.ts: admit() and continueSignIn() call recordDeniedSignIn
    - the Admin seam in src/services/admin.ts (recordDeniedSignIn, getLatestDeniedSignIn, both near lines 180–186 and 1354), implemented in src/services/admin.db.ts and src/services/admin.mock.ts (sample store in src/services/mock/admin/staff.ts)
    - the type DeniedSignIn and DeniedReason in src/services/admin.types.ts
  - Prior art to copy:
    - Staff Activity list:
      - src/services/staff-activity.core.ts: Owners only via roleRefusal, keyset on seq, PAGE_SIZE 50, fetching limit+1 to know if an older page exists
      - src/services/admin.staff-activity.db.ts and src/services/mock/admin/staff-activity.ts
      - src/services/admin.staff-activity.test.ts (both arms)
      - src/lib/admin/staff-activity-view.ts (URL params parse/href)
      - src/components/admin/settings/staff-activity-list.tsx (+ test)
      - src/app/admin/(shell)/settings/activity/page.tsx
    - Tabs in the URL: src/components/admin/users/users-tabs.tsx (Users list ?tab=beta-testers)
    - Manila time: src/lib/admin/time.ts (formatLoggedAt, used by the 403 screen)
    - Seam tests that run against both arms: follow the pattern admin.staff-activity.test.ts uses. If you add a new db-arm suite file, register it wherever vitest.config.ts lists the Admin DB suites.

WHAT TO BUILD
1. Seam call listRefusedSignIns(actor, { before: number | null }). It returns AdminResult<{ entries: { id, email, reason, at }[]; olderBefore: number | null }>, newest first (highest seq first), 50 per page.
   - Owners only: an Editor gets a refusal (use roleRefusal with a message such as "ONLY AN OWNER CAN SEE REFUSED SIGN-INS") and no rows.
   - Read-only, and reading isn't recorded.
   - Put the shared rules in a small core module, the way staff-activity.core.ts does, with a store interface implemented by both arms.
2. URL: /admin/settings/activity?tab=refused[&before=<seq>]. With no tab, or any other tab value, the existing Staff Activity list shows exactly as today. Parse with zod in staff-activity-view.ts, or in a sibling module. A bad `before` (not a positive integer) is treated as the first page.
3. UI on the same screen: two tabs, "Staff Activity" and "Refused sign-ins", styled like users-tabs.
   - The Refused sign-ins tab shows a list. Each row has the email, the reason in words ("Not Staff" or "Invite expired") and the date and time in Manila (reuse time.ts), plus an "Older" link when olderBefore isn't null.
   - Empty state: "No refused sign-ins yet."
   - Use the existing Admin components and tokens, with no new design.
   - Accessible: a real tablist or nav with aria-current, the list as a list or table with headers.
4. The page still calls requireOwner first, so an Editor is redirected to the 403 screen exactly as today.

APPROACH
- Use the test-driven-development skill at the Admin seam first (both arms), then the view parsing, then the component, then the page.
- Follow AGENTS.md for every stack rule, and run the coding-standards skill before calling it done.
- Run verification-before-completion before you report.

ACCEPTANCE CRITERIA (each one needs a test)
Happy path:
- After three refused attempts are recorded (two not-staff, one invite-expired, at different times), an Owner's listRefusedSignIns returns them newest first, with the right email, reason and at. This holds in both arms.
- With 51 records, page one has 50 entries and olderBefore set, and page two (before=olderBefore) has the 1 oldest entry and olderBefore null. No record is repeated or skipped when a new refusal is recorded between the two page reads.
- End to end through the guard: a non-Staff identity going through admit() (sample arm) is redirected to the 403 screen, AND that email then appears first in an Owner's listRefusedSignIns.
- The component renders the email, "Not Staff" or "Invite expired", and the Manila time, plus the Older link when there's an older page.
- With no tab, the existing Staff Activity list renders unchanged (the existing staff-activity tests still pass untouched).
Sad paths:
- An Editor calling listRefusedSignIns gets a refusal and no entries (both arms).
- An Editor opening /admin/settings/activity?tab=refused is sent to the 403 "owners only" screen (page or guard test).
- ?tab=nonsense shows the Staff Activity list. ?tab=refused&before=abc, before=-5 and before=1.5 each show the first page, with no throw.
- With no records, the empty state shows.
- Nothing on the screen offers an action: no delete, no edit.

VERIFICATION
- While working: run single test files with pnpm vitest run <file>.
- Before reporting: pnpm lint && pnpm type:check && pnpm test
- DB-arm suites: the repo's PGlite harness covers them locally when Docker is off. Run db suites in batches of at most 10 files. If a DB-arm suite you didn't touch fails, check whether it also fails on HEAD before blaming your change, and say so in the report.
- e2e (optional, but welcome): add one admin spec to e2e/admin/settings.spec.ts for an Owner opening the Refused sign-ins tab in sample mode. Run e2e only in a scratch copy of the repo, never against the dev servers on :3000 or :3001 (check with lsof -i :3000 -i :3001), and never against the hosted project. e2e defaults to in-memory sample data.
- Don't run pnpm build in this working tree while :3000 or :3001 is up. Build in a scratch copy if needed (cp -cR node_modules for Turbopack). If a moved route leaves stale types, run pnpm exec next typegen.

GUARDRAILS
- DO NOT COMMIT, push, or open a PR. Leave the changes uncommitted on branch fix/uat-round-1 (create it from main if it doesn't exist; another session may share this tree, so touch only the files this ticket needs).
- No migration. Never connect to the hosted Supabase project. No test, seed or reset may touch it.
- Never print .env or any secret. Read only variable names.
- Emails in the list are personal data: Owners only, on the server, never sent to an Editor's browser.
- Don't change how or when refusals are recorded, and don't change the 403 screen's wording.

REPORT BACK
- Files changed or added, with a one-line summary each.
- Each acceptance criterion, with the test that covers it.
- The exact commands you ran and their pass/fail counts, including any pre-existing failures that also fail on HEAD.
- Anything you noticed but left out of scope.
```
