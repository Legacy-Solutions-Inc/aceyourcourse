# 06 — A Topic emptied of content can be deleted

**From UAT:** C-10 (after deleting every card, the Topic still counts as "has a deck" and can't be deleted).

**What to build:** "Has content" means real content, not leftover rows. A Topic is empty when its deck has 0 cards, its quiz has 0 questions not marked removed, and it has no Reviewer PDF. Deleting an empty Topic also deletes its empty deck and quiz rows (children first, because the foreign keys are RESTRICT), each recorded in Staff Activity. The Exam/Subject delete guard counts content the same way.

**Blocked by:** None.

**Status:** done

- [ ] A Topic whose deck had cards that were all deleted can be deleted, along with its empty deck row
- [ ] The same for a quiz whose questions were all removed (the removed questions and that quiz's attempts go with it)
- [ ] Sad path: a Topic with 1 card, 1 active question or a Reviewer PDF is still refused with the current message
- [ ] Sad path: the Exam/Subject guard still refuses when real content exists, and allows deletion when only empty rows remain
- [ ] Both arms (sample and database); no migration

## Comments

**Run if-ayc-uat-fixes-20261212071931** — lean mode

A Topic now counts as empty when its deck has no cards, its quiz has no questions left in it, and it has no Reviewer PDF. Deleting it also deletes the empty deck and quiz, along with the quiz's removed questions and attempts. The deck, quiz and Topic are each recorded in Staff Activity, all or nothing. The Exam and Subject delete guards use the same rule. It works in both arms, with no migration.

Core changes are in src/services/content.rules.ts, src/services/mock/admin/topic-records.ts and src/services/admin.db.ts (two grouped count queries, no items loaded). I also updated the confirm dialog text, one line of the spec and one e2e expectation.

The last full coverage run ended with one failure, in a test file I didn't change (question-form.test.tsx). It passed three times when run alone. The e2e suites were not run.

**Acceptance criteria**

- ✅ proven — A Topic whose deck had cards that were all deleted can be deleted, along with its empty deck row: admin.topics.test.ts: "deletes a Topic whose cards were all deleted, with its deck, each in Staff Activity". Passes in both arms.
- ✅ proven — The same for a quiz whose questions were all removed (the removed questions and that quiz's attempts go with it): admin.topics.test.ts: "deletes a Topic whose questions were all removed, with its quiz, those questions and its attempts". It submits a real attempt first, then checks the quiz, question and attempt are gone. Passes in both arms.
- ✅ proven — Sad path: a Topic with 1 card, 1 active question or a Reviewer PDF is still refused with the current message: admin.topics.test.ts: "refuses a Topic with 1 card / 1 question / a Reviewer PDF, and deletes nothing", and "refuses a Topic with a deck, quiz and Reviewer PDF, naming each". Both pass in both arms.
- ✅ proven — Sad path: the Exam/Subject guard still refuses when real content exists, and allows deletion when only empty rows remain: admin.topics.test.ts: "refuses to delete a Subject whose Topics hold content, saying what", "refuses to delete an Exam whose Topics hold content, saying what", and "deletes an empty Subject / Exam, whose decks and quizzes hold nothing, with them, each in Staff Activity". All pass in both arms.
- ✅ proven — Both arms (sample and database); no migration: admin.topics.test.ts passes 42/42 in the unit project (sample arm) and 42/42 in the db project on local PGlite (Postgres 17). No files changed under supabase/migrations.
- ✅ proven — From the prompt: a failure partway through leaves everything in place: admin.topics.test.ts: "deletes nothing when the delete fails partway". It makes the Staff Activity write fail, then checks the Topic, deck, quiz and removed question are all still there. Passes in both arms.

**Decisions I made**

- An emptied deck or quiz is treated as no content everywhere the Topic rule is read. The Topics list therefore shows EMPTY for it, and the Exam page's content counts leave it out.
- The sample data's decks and quizzes start with no cards or questions, so under the new rule sample Topics such as Algebra are empty and deletable. Simple Curves is blocked only by its Reviewer PDF. I updated the existing test expectations, and e2e/admin/content.spec.ts, to match.
- The test helper putContent now creates a deck with 1 card or a quiz with 1 question, because a bare row is no longer content.
- The confirm dialog said "nothing else goes with it", which is no longer always true. It now reads: "It’s empty. If it once had a quiz, Members’ past attempts go with it. This can’t be undone." The Exam and Subject delete dialogs are unchanged.
- Staff Activity records the deck, then the quiz, then the Topic, each with action "delete" and its full record as the before value. Removed questions are not recorded one by one.
- The sample arm's delete now puts everything back if it fails partway, matching the database transaction.
- Save stamps of removed questions stay in the stamps table, in both arms. They were already unused once a question was removed, and nothing reads them.
- Figure image files of removed questions are not deleted from the private bucket when their quiz goes. The ticket doesn't mention files.
- I added the definition of an empty Topic to the Topics editor section of docs/specs/2026-10-29-ayc-v1.md.

**Review**: core

- [nit] core/spec: Deleting an emptied quiz's Topic leaves the stamps of its removed questions behind. deleteTopics drops the `quiz:<id>` stamp and the Topic stamp, but not the `question:<id>` stamps of the removed questions that go with the quiz.

**Gates**: lint ✅, type-check ✅, test-coverage ✅, build ✅
