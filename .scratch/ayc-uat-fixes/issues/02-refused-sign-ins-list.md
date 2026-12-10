# 02 — Owners can see refused Admin sign-ins

**From UAT:** A-05 (9–10 Dec 2026). Spec story 53; spec line 692 ("There's no list of denied attempts until Phase 4"), which Phase 4 never delivered.

**What to build:** When someone who isn't Staff (or whose Invite expired) tries the Admin, the 403 screen tells them "This attempt was logged". The attempt is saved in `denied_sign_ins`, but no screen shows it. Owners get a **Refused sign-ins** tab on the Staff Activity screen (Settings → Activity) listing each refused attempt, newest first: the email, the reason (not Staff / Invite expired) and the time in Manila. It's read-only and Owners only.

**Blocked by:** None — can start immediately.

**Status:** ready-for-agent

- [ ] Settings → Activity has two tabs: "Staff Activity" (default, unchanged) and "Refused sign-ins" (`?tab=refused`)
- [ ] The tab lists refused attempts newest first, 50 per page, with keyset paging on `seq` (an "Older" link)
- [ ] Each row: email, reason in words, date and time in Manila
- [ ] Empty state when there are none
- [ ] Sad path: an Editor is refused on the server (403 screen, and the seam returns a refusal with no rows)
- [ ] Sad path: a bad `before` or `tab` value in the address falls back safely (first page, or the default tab), with no crash
- [ ] Recording is proven end-to-end: a refused sign-in through the Staff Guard appears in the list
- [ ] Works in both arms (sample and database). No migration: the table and its `seq` already exist.
