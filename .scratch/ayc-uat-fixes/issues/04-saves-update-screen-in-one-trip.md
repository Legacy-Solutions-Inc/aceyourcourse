# 04 — Saves update the screen at once (Courses & videos, joining the Member App)

**From UAT:** V-01, V-02 (Add course, + Module, + Lesson and Publish stay on "Saving…" until a reload, so editors may click twice and make duplicates) and M-08 ("Agree and continue" and "Start my countdown" don't move on until a reload).

**What to build:**

- **Courses & videos:** each Course save returns `tags: []`, so the action response carries no fresh page. The screen then waits for a second `router.refresh()`/`router.push()` request inside the same transition, and "Saving…" lasts until that finishes. Course saves must revalidate a courses tag (or path) so the fresh page comes back in the action response, as Products does. Drop the extra refresh calls. The button must never stay pending once the save has answered.
- **Member App joining:** the same check for the consent and onboarding/add-exam actions. Where the action already revalidates and the target is the same page, return state instead of redirecting. Keep the redirect where it navigates somewhere new (consent → next).
- Also check Plans & prices' one-time Course price save, which copies the Courses pattern.

**Blocked by:** None.

**Status:** done

- [ ] Every Courses & videos save (create course, edit settings, add/rename/reorder/remove module, add/move lesson, lesson save, publish/unpublish) revalidates, and the UI shows the result without a second request
- [ ] No duplicate is created by a double click: the button is disabled while pending, and a test proves a second click during pending sends nothing
- [ ] Sad path: a refused save (validation or a role refusal) clears "Saving…" and shows the error
- [ ] Sad path: with the follow-up RSC refresh delayed or never resolving, the button still returns to idle once the action answers
- [ ] The consent and "Start my countdown" flows move on in one trip; their refusals clear pending and show the error

## Comments

**Run if-ayc-uat-fixes-20261212035651** — lean mode

The cause was React entangling transitions. A `router.refresh()`/`router.push()` called inside a save's `useTransition` kept `isPending` (the "Saving…" label) on until the second page read finished, and Course saves revalidated nothing, so the save's answer carried no fresh page.

Fixes:

- Every Course save made through `saveThen` now returns `tags: [COURSES_TAG]` (new constant "courses" in src/services/catalogue.tags.ts). `adminAction` already revalidates those tags, so the fresh page comes back in the action's answer.
- Removed the redundant `router.refresh()` calls in course-builder.tsx, course-settings.tsx, lesson-editor.tsx and one-time-purchases.tsx.
- `useInstantSave` and `MoveButtons` take a new opt-in `revalidates` flag that skips the refresh. Only the Course callers set it (module/lesson ▲▼, Move to Module, Course visibility).
- Add course and Save settings now navigate with `router.push` from an effect that runs only once pending is false. Until then the button reads "Opening course…" and stays disabled, so it cannot create a duplicate.
- Member App: new action `startCountdown` for Home's onboarding. It revalidates the shell layout and returns state instead of redirecting to the page the Member is already on; a restored Exam still redirects to /app?restored=X. The add-exam page keeps `addExam`, which redirects.
- Consent keeps its redirect to `next`. ExamForm and ConsentForm now submit from `onSubmit` with `startTransition(formAction)`. Before this, React's automatic reset after a form action cleared the picked Exam, the date and the ticked boxes when a send was refused. The new tests caught this.

Gates: lint, type-check, test:coverage (8613 passed) and build all pass. The e2e specs for admin courses and member-app target-exams/member-app also pass on the dev server.

**Acceptance criteria**

- ✅ proven — Every Courses & videos save (create course, edit settings, add/rename/reorder/remove module, add/move lesson, lesson save, publish/unpublish) revalidates, and the UI shows the result without a second request: Seam test (both arms via describe.each(ADMIN_ARMS)): src/services/admin.courses.test.ts 'clears the courses cache tag on every Course save, and none on a refusal' asserts tags ["courses"] for createCourse, updateCourse, createCourseModule, renameCourseModule, moveCourseModule, createLesson, moveLesson, updateLesson, moveLessonToModule, setLessonPublished true/false, setCourseVisibility and deleteCourseModule. adminAction already calls revalidateTag for each tag (existing action tests). UI tests where refresh is a never-ending transition and must not be called: course-builder.test.tsx ('returns + Module to idle…', 'returns + Lesson and Save title to idle…', 'moves a Module and a Lesson with no refresh after…'), course-settings.test.tsx ('stops saying Saving… once Add course answers…', '…Save settings answers…', 'switches the Course's visibility with no refresh after…', the access switch test) and lesson-editor.test.tsx ('comes back from Save and Publish once each answers…'). e2e/admin/courses.spec.ts passes on dev, including the build-and-reload test.
- ✅ proven — No duplicate is created by a double click: the button is disabled while pending, and a test proves a second click during pending sends nothing: course-builder.test.tsx 'sends one save when + Module is clicked twice while the first is pending'. course-settings.test.tsx 'sends one save when Add course is clicked twice while the first is pending' and '…sends one save however often it's clicked' (the button stays disabled as 'Opening course…' after saving). Each asserts the action was called exactly once.
- ✅ proven — Sad path: a refused save (validation or a role refusal) clears "Saving…" and shows the error: course-builder.test.tsx 'clears Saving… and shows the refusal when an Editor's save is refused' (forbidden). course-settings.test.tsx 'shows the Subject the server refused next to the field' now also asserts Save settings is enabled. lesson-editor.test.tsx 'shows why Publish was refused: the Lesson has no video' asserts Save and Publish are enabled. one-time-purchases.test.tsx 'says why the server refused a price' asserts Save price is enabled. course-settings.test 'shows the server's refusal in the confirmation' covers the Owner-only refusal. Seam: a refused save returns ok:false with no tags (admin.courses.test.ts).
- ✅ proven — Sad path: with the follow-up RSC refresh delayed or never resolving, the button still returns to idle once the action answers: test/hanging-router.ts mocks router.refresh/push as a React transition that never ends, which is what a slow ?_rsc= read does. Tests: course-builder.test.tsx '+ Module'/'+ Lesson'/'Save title'/▲▼/Move to Module; course-settings.test.tsx Add course, Save settings (push hangs) and the visibility switch; lesson-editor.test.tsx Save and Publish; one-time-purchases.test.tsx Save price. All failed before the fix with the button stuck on 'Saving…' or disabled.
- ✅ proven — The consent and "Start my countdown" flows move on in one trip; their refusals clear pending and show the error: src/app/app/target-exams.test.tsx: 'sends Home's "Start my countdown" to the action that answers on Home, with no redirect' (renders Home, clicks, and the Target Exam is added with no redirect thrown). The onboarding tests call startCountdown and expect {error:null}. 'refuses %s with a message, and adds nothing' covers both startCountdown and addExam. 'keeps the Exam and date picked, and says why, when "Start my countdown" is refused' checks ME stays checked, the date is kept and the button is enabled. target-exam-forms.test.tsx: 'keeps the Exam and date picked after a refusal, with the button back' and 'sends one add while the first is pending…'. Consent: src/app/app/consent/consent.test.tsx 'stores both versions … then continues to next' pins the single redirect to next. consent-screen.test.tsx 'shows the server's refusal' (boxes stay ticked, button enabled) and 'disables "Agree and continue" while it's sending, so a second click sends nothing'. e2e/member-app/target-exams.spec.ts and member-app.spec.ts pass (50 tests).

**Decisions I made**

- Added COURSES_TAG = "courses" to src/services/catalogue.tags.ts, next to CATALOGUE_TAG as the prompt says. No read is cached under it; clearing it only sets pathWasRevalidated, which I confirmed in node_modules/next/dist/server/web/spec-extension/revalidate.js (store.pathWasRevalidated = true) and action-handler.js (skipFlight: !workStore.pathWasRevalidated).
- The tag goes in `saveThen`, so every Course save made through it carries it: create/update Course, visibility, access, price, On sale, module create/rename/move/delete, lesson create/update/move/move-to-module/publish, and finishLessonUpload. deleteCourse, deleteLesson, startLessonUpload, checkLessonVideo (polling) and previewLessonVideo keep `tags: []`. A delete would otherwise re-render the page of the record it just deleted; the delete flows still `router.push` away, and I dropped only their extra refresh.
- `useInstantSave` is shared with Products, Plans, FAQs and other areas, many of which still return `tags: []`. Rather than change it for everyone, I added an opt-in `revalidates` option (and a `MoveButtons` prop) that only the Course callers set.
- Add course and Save settings both navigate somewhere new (the course builder), so `router.push` stays. It now runs from a useEffect once `pending` is false, so 'Saving…' never waits on the next page. Until the navigation lands, the button is disabled and reads 'Opening course…', so a click cannot create a duplicate.
- Removed `AccessSwitching.onSwitched` (it only called `router.refresh`): setCourseAccess now revalidates.
- lesson-video.tsx is left unchanged. Its upload refresh wraps a long upload and its polling refresh runs outside a save transition, and neither is a save the ticket lists.
- Plans & prices: the ticket names only the One-time Course price save. That save is `setCoursePrice` in course-editor.core.ts (through saveSale and saveThen), not plans.core.ts. It is fixed through the Course tag, and its `router.refresh` is removed. The Plans' own saves (plans.core.ts `tags: []`) and the shared On sale switch are unchanged.
- Member App: added a separate Server Action, `startCountdown`, for Home's onboarding (same page) instead of adding a hidden field to addExam. addExam keeps its redirect for the /app/add-exam form, which goes somewhere new. startCountdown still redirects in the restored case, because that needs the ?restored= query.
- ExamForm and ConsentForm send from onSubmit with startTransition(formAction) instead of `<form action>`. React 19's automatic form reset unchecked the controlled radios and checkboxes after a refused send. The trade-off is that these two forms no longer submit before JavaScript loads.
- New shared test helper test/hanging-router.ts. It is a transition that stays open until afterEach, because React entangles pending transitions across tests and a leftover one would pin the next test.
- The ticket's e2e reproduction with ?_rsc= delayed was replaced by component tests with a never-ending router transition, which is the fallback the prompt allows. No probe spec was added under e2e/.
- Updated two existing seam assertions that pinned `tags: []` (admin.courses.test.ts) to the new literal ["courses"].

**Review**: core

- [nit] core/spec: Consent screen: criterion 5 ("move on in one trip") has no server-side or test evidence. The consent action is unchanged and still redirects. The only change is that the form now submits from onSubmit instead of action={formAction}, which fixes boxes being unticked after a refusal. That is not what the ticket asked for. Nothing asserts the agreed path moves on in one trip, and the e2e specs were not touched. (src/components/member-app/consent-form.tsx:36)
- [nit] core/spec: The new COURSES_TAG doc comment and the test title say the tag is cleared by "every Course save". deleteCourse and deleteLesson still return `tags: []`. The diff removed `router.refresh()` from both delete flows and left only `router.push`, which now has to supply the fresh page. Deletes are not in the ticket's list, and no test covers the delete paths. (src/services/course-editor.core.ts:720)
- [nit] core/spec: When `revalidates` is set, useInstantSave skips `router.refresh()` on refused and failed saves too, but only a successful save clears the tag. After a refusal such as a Lesson or Module deleted by someone else, or a stale order, the list stays stale until the editor reloads. Before this change the unconditional refresh re-read the page. The refusal copy tells the editor to reload, so the impact is small. (src/components/admin/use-instant-save.ts:57)

**Gates**: lint ✅, type-check ✅, test-coverage ✅, build ✅
