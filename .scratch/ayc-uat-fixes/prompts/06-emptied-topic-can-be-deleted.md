# Executer prompt — 06 A Topic emptied of content can be deleted

Ticket: `.scratch/ayc-uat-fixes/issues/06-emptied-topic-can-be-deleted.md` · Blocked by: see ticket · Branch: `fix/uat-round-1` (exists; shared by every UAT fix ticket)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js 15 (App Router, Server Actions), TypeScript and Postgres engineer working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, work test-first, and stop to ask whenever the brief, the spec or the code doesn't settle a decision, or when the code contradicts what this brief says.

GOAL
An Editor can delete a Topic once it has no real content. Today, after every card in a Topic's deck is deleted, the Topic still counts as "has a deck" and can't be deleted (UAT C-10). The same flaw affects quizzes whose questions were all removed, and the Exam/Subject delete guard.

CONTEXT
- Read first: AGENTS.md, CLAUDE.md, CONTEXT.md (domain terms), the relevant parts of docs/specs/2026-10-29-ayc-v1.md, and the ticket file named at the top.
- Investigated cause (verify each claim):
  - "Has content" means a deck or quiz ROW exists: src/services/content.rules.ts ~41–46 finds the row, and ~142–148 returns its visibility; src/services/admin.schema.ts ~1770–1776 blocks on any deck.
  - Deleting the last card keeps the deck row and only hides it (src/services/deck-editor.core.ts ~381–391). No code deletes a deck or quiz row.
  - Questions are soft-deleted (removed_at; src/lib/db/schema.ts ~799–830).
  - The db arm doesn't load cards or questions (src/services/admin.db.ts ~147–154).
  - decks, quizzes and reviewer_pdfs.topic_id are ON DELETE RESTRICT (supabase/migrations/20261117151546_member_content.sql ~70–72). That's why the db arm says "now has content" (admin.db.ts ~962–965).
  - The Exam/Subject guard (contentCountsOf, ~152–163) counts rows the same way.
- Spec: story 133n ("(when empty) delete Topics") and ~1129 ("delete only when the Topic is empty").
- Decided rule (planner's call): a Topic is EMPTY when its deck (if any) has 0 cards, its quiz (if any) has 0 questions with removed_at null, and it has no Reviewer PDF. Deleting an empty Topic deletes its empty deck and quiz rows first (children before the Topic, because of RESTRICT), then the Topic. Each deletion is recorded in Staff Activity like other content deletes. Deleting the quiz removes its removed-marked questions and its quiz_attempts too. That's acceptable because the Topic goes with them. Mention it in the confirm text only if the dialog already explains consequences.

SCOPE
- src/services/content.rules.ts, admin.schema.ts (topic delete guard), the content seam core plus its db and mock arms (deleteTopic, contentCountsOf), and admin.db.ts loading of card and active-question counts (counts only, not the full rows).
- src/components/admin/content/topics-editor.tsx and src/lib/admin topics view only if the "has content" display must change.
- Tests: admin.topics.test.ts, topics-view.test.ts, topics-editor.test.tsx, admin.deck.test.ts, admin.quiz.test.ts, plus the Exam/Subject delete tests.
- No migration. If the RESTRICT order can't be satisfied without a migration, stop and ask.

WHAT TO BUILD
1. Red test at the seam (both arms): import a Topic's deck, delete every card, then delete the Topic. Today it's refused.
2. Add the counts, apply the emptiness rule in the guard, and delete the empty children before the Topic in one transaction, with Staff Activity records.
3. Repeat for a quiz with all questions removed, and for the Exam/Subject guard.

APPROACH
- Use the test-driven-development skill: write each failing test first, watch it fail for the right reason, then make it pass. Use systematic-debugging if something behaves unexpectedly.
- Seam tests run against BOTH arms (sample and database) where the code has both. Follow the existing test file's pattern. New member.*.test.ts files must join MEMBER_SUITES in vitest.config.ts. New Admin DB suites go wherever vitest.config.ts lists them.
- Follow AGENTS.md for every stack rule. Run the coding-standards skill, then verification-before-completion, before reporting.

ACCEPTANCE CRITERIA (each needs a test)
Happy path:
- A Topic whose deck had cards that were all deleted can be deleted. Its deck row and Topic row are gone, and Staff Activity records both (both arms).
- A Topic whose quiz had questions that were all removed can be deleted. The quiz row, its removed questions and its attempts are gone.
- A Topic with no deck, quiz or PDF can still be deleted as before.
- A Subject or Exam whose only content rows are empty can be deleted.
Sad paths:
- A Topic with 1 card, OR 1 question with removed_at null, OR a Reviewer PDF is refused with the existing message, and nothing is deleted.
- The Subject/Exam guard still refuses when any real content exists.
- An Editor without permission (if the guard differs by role) is refused as today.
- A failure partway through (simulated db error after deleting the deck) leaves everything in place, because it runs in one transaction.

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
