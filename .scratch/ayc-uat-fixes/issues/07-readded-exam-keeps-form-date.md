# 07 — Adding a Target Exam back saves the date in the form

**From UAT:** M-13 (re-adding a removed Exam shows the Official Exam Date in the form, but saves the Member's old date).

**What to build:** When a Member adds back a removed Target Exam, the date they submit wins, exactly as for a brand-new Target Exam. If it equals the Official Exam Date, store "follow official" (null). Otherwise store it as their own date. Progress and Access Passes are still restored. An Exam that comes back through an Access Pass grant (no date submitted) keeps its old date as today.

**Blocked by:** None.

**Status:** ready-for-agent

- [ ] Re-add with the date the form pre-fills (Official) → follows Official (null), and the countdown shows the Official date
- [ ] Re-add with a different date → that date is saved
- [ ] Progress and Access Pass are still there after re-adding
- [ ] Sad path: an invalid or past date is refused as for a new Target Exam
- [ ] A grant that re-adds an Exam keeps the stored date (unchanged behaviour)
