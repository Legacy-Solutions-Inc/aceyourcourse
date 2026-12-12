# 08 — Giving or removing a Course asks for a reason

**From UAT:** V-11 ("Give Course" has no reason field, unlike "Grant Access Pass").

**What to build:** "Give course" and "Remove course" on the Member page ask for a reason, required and up to 500 characters, using the same rules and messages as Grant Access Pass. The reason is saved in the Staff Activity record (the give record's after, the remove record's after). No migration, and the Courses row doesn't show it.

**Spec change:** story 182 gains "with a reason that's logged".

**Blocked by:** None.

**Status:** done

- [ ] Give with a reason → the Course is given and the Staff Activity after includes the reason
- [ ] Remove with a reason → the Course is removed and Staff Activity includes the reason
- [ ] Sad path: a blank, whitespace-only or 501-character reason is refused with the same messages as grants, and nothing changes
- [ ] Sad path: an Editor is still refused

## Comments

**Run if-ayc-uat-fixes-20261212071931** — lean mode

"Give Course" and "Remove Course" on the Member page now require a reason of up to 500 characters, with the same field, label and messages as Grant Access Pass. The reason is checked in the dialog, in the Server Action and at the seam. It is saved only in Staff Activity: in the give record's after, and as { reason } in the remove record's after. There is no migration, and the Courses row is unchanged. Story 182 in docs/specs/2026-10-29-ayc-v1.md now says "with a reason that's logged in Staff Activity (added 2026-12-11, UAT V-11)". Main files: src/services/admin.schema.ts, src/services/course-ownership.core.ts and src/components/admin/users/member-courses.tsx. The seam suites ran on the sample arm only; their database arm was skipped locally and runs in CI.

**Acceptance criteria**

- ✅ proven — Give with a reason → the Course is given and the Staff Activity after includes the reason: src/services/admin.course-ownership.test.ts: giveCourse "gives a Member a separately sold Course…" and "logs it in Staff Activity, with who gave it and why" (sample arm; the database arm uses the same core and runs in CI). Also member-courses.test.tsx "sends the Member, the Course and the reason…" and the e2e spec in e2e/admin/users.spec.ts.
- ✅ proven — Remove with a reason → the Course is removed and Staff Activity includes the reason: src/services/admin.course-ownership.test.ts: removeCourse "removes a given Course…" and "logs it in Staff Activity, with when it was given and why it went" (sample arm; database arm in CI). Also member-courses.test.tsx "asks first, then sends the Member, the Course and the reason…" and the e2e spec.
- ✅ proven — Sad path: a blank, whitespace-only or 501-character reason is refused with the same messages as grants, and nothing changes: src/services/admin.course-ownership.test.ts: "refuses a blank reason / a reason of spaces / a reason of 501 characters, changing nothing" for both give and remove, comparing a snapshot before and after. Also the courseOwnershipInputSchema cases in admin.schema.test.ts, and the member-courses.test.tsx cases that show the error under the field and keep the chosen Course.
- ✅ proven — Sad path: an Editor is still refused: src/services/admin.course-ownership.test.ts: "refuses an Editor on the server, changing nothing" for give and remove. Also the Owner-only entries for giveMemberCourse and removeMemberCourse in src/app/admin/actions.permissions.test.ts.

**Decisions I made**

- The dialog checks the reason with the shared courseOwnershipInputSchema before sending, because the prompt asks for a client-side refusal. The Grant dialog only shows the server's refusal. The messages are the same.
- The reason field is the single-line AdminTextField that the Grant dialog uses. The prompt says both "textarea" and "the same field component"; I followed the second.
- The remove record's after becomes { reason } instead of null, and before is unchanged, as the prompt decided.
- Placeholders: "e.g. Goodwill after a complaint" for give and "e.g. Given by mistake" for remove.
- Four files outside the prompt's scope list changed. src/app/admin/actions.permissions.test.ts, test/member-records.ts and e2e/admin/users.spec.ts called these actions without a reason, and one comment in src/services/admin.ts was updated.

**Review**: core

**Gates**: lint ✅, type-check ✅, test-coverage ✅ (flaky), build ✅
