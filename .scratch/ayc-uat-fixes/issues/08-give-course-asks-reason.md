# 08 — Giving or removing a Course asks for a reason

**From UAT:** V-11 ("Give Course" has no reason field, unlike "Grant Access Pass").

**What to build:** "Give course" and "Remove course" on the Member page ask for a reason, required and up to 500 characters, using the same rules and messages as Grant Access Pass. The reason is saved in the Staff Activity record (the give record's after, the remove record's after). No migration, and the Courses row doesn't show it.

**Spec change:** story 182 gains "with a reason that's logged".

**Blocked by:** None.

**Status:** ready-for-agent

- [ ] Give with a reason → the Course is given and the Staff Activity after includes the reason
- [ ] Remove with a reason → the Course is removed and Staff Activity includes the reason
- [ ] Sad path: a blank, whitespace-only or 501-character reason is refused with the same messages as grants, and nothing changes
- [ ] Sad path: an Editor is still refused
