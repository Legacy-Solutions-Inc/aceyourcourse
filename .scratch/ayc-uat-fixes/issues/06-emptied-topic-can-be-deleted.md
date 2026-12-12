# 06 — A Topic emptied of content can be deleted

**From UAT:** C-10 (after deleting every card, the Topic still counts as "has a deck" and can't be deleted).

**What to build:** "Has content" means real content, not leftover rows. A Topic is empty when its deck has 0 cards, its quiz has 0 questions not marked removed, and it has no Reviewer PDF. Deleting an empty Topic also deletes its empty deck and quiz rows (children first, because the foreign keys are RESTRICT), each recorded in Staff Activity. The Exam/Subject delete guard counts content the same way.

**Blocked by:** None.

**Status:** ready-for-agent

- [ ] A Topic whose deck had cards that were all deleted can be deleted, along with its empty deck row
- [ ] The same for a quiz whose questions were all removed (the removed questions and that quiz's attempts go with it)
- [ ] Sad path: a Topic with 1 card, 1 active question or a Reviewer PDF is still refused with the current message
- [ ] Sad path: the Exam/Subject guard still refuses when real content exists, and allows deletion when only empty rows remain
- [ ] Both arms (sample and database); no migration
