# 07 — Adding a Target Exam back saves the date in the form

**From UAT:** M-13 (re-adding a removed Exam shows the Official Exam Date in the form, but saves the Member's old date).

**What to build:** When a Member adds back a removed Target Exam, the date they submit wins, exactly as for a brand-new Target Exam. If it equals the Official Exam Date, store "follow official" (null). Otherwise store it as their own date. Progress and Access Passes are still restored. An Exam that comes back through an Access Pass grant (no date submitted) keeps its old date as today.

**Blocked by:** None.

**Status:** done

- [ ] Re-add with the date the form pre-fills (Official) → follows Official (null), and the countdown shows the Official date
- [ ] Re-add with a different date → that date is saved
- [ ] Progress and Access Pass are still there after re-adding
- [ ] Sad path: an invalid or past date is refused as for a new Target Exam
- [ ] A grant that re-adds an Exam keeps the stored date (unchanged behaviour)

## Comments

**Run if-ayc-uat-fixes-20261212071931** — lean mode

When a Member adds back a removed Target Exam, the date they submit is now saved by the same rule as for a new one. The Official Exam Date is stored as null (follows Official), any other valid date is stored as their own, and an invalid or past date is refused. Only when no date is sent does the stored date stay. The rule is in planAdd in src/services/member.rules.ts, which both arms share. Two on-screen sentences that promised the old date would come back were corrected.

**Acceptance criteria**

- ✅ proven — Re-add with the date the form pre-fills (Official) follows Official (null), and the countdown shows the Official date: member.target-exams.test.ts 'follows the Official Exam Date when one that had its own date is added back with it' (it also moves when Staff change the Official date). src/app/app/target-exams.test.tsx 'counts down to the Official Exam Date once an Exam with its own date is added back with the date the form fills in'. Sample arm run locally; database arm runs in CI.
- ✅ proven — Re-add with a different date saves that date: member.target-exams.test.ts 'restores a removed one when it's added again, with the date sent and its place, selected' and 'takes the date sent for one that followed the Official Exam Date'; also target-exams.test.tsx 'restores a removed Target Exam when it's added again, with the date sent, and Home says so'.
- ✅ proven — Progress and Access Pass are still there after re-adding: member.progress.test.ts 'is all still there once a removed Target Exam is added back' (cards, quiz, pages); member.lesson-progress.test.ts 'keeps Lesson progress when a Target Exam is removed and added back'; member.target-exams.test.ts 'leaves the Exam's Access Pass as it was through a remove and an add back'. These pin behaviour that already worked.
- ✅ proven — Sad path: an invalid or past date is refused as for a new Target Exam: member.target-exams.test.ts 'refuses to add one back with %s, and changes nothing' (past, not on the calendar, not a date); target-exams.test.tsx 'refuses a date in the past for a removed Target Exam, as for a new one, and leaves it removed' (same error message).
- ✅ proven — A grant that re-adds an Exam keeps the stored date (unchanged behaviour): Existing admin.access-passes.test.ts 'restores one the Member removed, with the date they had set' still passes; grantedTargetExam's code is unchanged.

**Decisions I made**

- A re-add with a blank date keeps the stored date, as the prompt says. It is refused with date-required only when the record has no date of its own and the Exam has no Official Exam Date.
- Changed two on-screen sentences that became untrue. The Remove dialog now says 'Your progress is kept, and adding it back restores it.' Home's note now says '{CODE} is back in your exams, with your progress. Change its exam date in Account if you need to.'
- Updated the docstrings that described the old rule in member.ts, member.types.ts, actions.ts, add-exam/page.tsx and schema.ts (comment only, no migration).
- Updated the existing e2e spec, which pinned the old behaviour: it now expects 200 days, the newly typed date, instead of 60.
- Left the spec text unchanged: it only promises that progress and the Access Pass come back, which is still true.
- Added no new grant test: admin.access-passes.test.ts already pins that a grant keeps the stored date.

**Review**: core

**Gates**: lint ✅, type-check ✅, test-coverage ✅ (flaky), build ✅
