# 04 — Saves update the screen at once (Courses & videos, joining the Member App)

**From UAT:** V-01, V-02 (Add course, + Module, + Lesson and Publish stay on "Saving…" until a reload, so editors may click twice and make duplicates) and M-08 ("Agree and continue" and "Start my countdown" don't move on until a reload).

**What to build:**

- **Courses & videos:** each Course save returns `tags: []`, so the action response carries no fresh page. The screen then waits for a second `router.refresh()`/`router.push()` request inside the same transition, and "Saving…" lasts until that finishes. Course saves must revalidate a courses tag (or path) so the fresh page comes back in the action response, as Products does. Drop the extra refresh calls. The button must never stay pending once the save has answered.
- **Member App joining:** the same check for the consent and onboarding/add-exam actions. Where the action already revalidates and the target is the same page, return state instead of redirecting. Keep the redirect where it navigates somewhere new (consent → next).
- Also check Plans & prices' one-time Course price save, which copies the Courses pattern.

**Blocked by:** None.

**Status:** ready-for-agent

- [ ] Every Courses & videos save (create course, edit settings, add/rename/reorder/remove module, add/move lesson, lesson save, publish/unpublish) revalidates, and the UI shows the result without a second request
- [ ] No duplicate is created by a double click: the button is disabled while pending, and a test proves a second click during pending sends nothing
- [ ] Sad path: a refused save (validation or a role refusal) clears "Saving…" and shows the error
- [ ] Sad path: with the follow-up RSC refresh delayed or never resolving, the button still returns to idle once the action answers
- [ ] The consent and "Start my countdown" flows move on in one trip; their refusals clear pending and show the error
