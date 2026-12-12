import type { StaffActor } from "@/services/admin.types";
import { activityRecord } from "@/services/content-editor.core";
import { itemCountsOf } from "@/services/content.rules";
import type { ContentItemCounts, Topic } from "@/services/content.types";
import { getSampleStore } from "@/services/mock/sample-store";
import { quizRecordOf } from "@/services/quiz-editor.core";

// The sample arm's Topic records, shared by the Topics area (topics.ts) and
// the Exam pages area (exam-pages.ts), whose Exam and Subject deletes take
// their empty Topics, and those Topics' empty decks and quizzes, with them. Not part of the seam itself.

/** A Topic's name record, for the stamp its rename checks. */
export const topicRecordOf = (id: string) => `topic:${id}`;

/** One Staff Activity record for a change to a Topic. */
export function recordTopicActivity(
  actor: StaffActor,
  now: Date,
  change: { entityId: string; action: string; before: unknown; after: unknown },
): void {
  const store = getSampleStore();
  store.staffActivity = [
    ...store.staffActivity,
    {
      id: crypto.randomUUID(),
      at: now.toISOString(),
      actor: { email: actor.email, name: actor.name },
      entity: "topic",
      entityId: change.entityId,
      action: change.action,
      before: structuredClone(change.before),
      after: structuredClone(change.after),
    },
  ];
}

/** How many items each deck and quiz has: the database arm's counts, or the sample data's own. */
export function itemCountsOfStore(): ContentItemCounts {
  const store = getSampleStore();
  return store.itemCounts ?? itemCountsOf(store.cards, store.questions);
}

/**
 * Deletes the Topics that match, with the empty decks and quizzes they have
 * (the delete was refused if any held content) and their stamps, each
 * recorded in Staff Activity with every value it had. All or nothing: should
 * any part of it fail, the parts already applied are put back.
 */
export function deleteTopics(
  actor: StaffActor,
  now: Date,
  matches: (topic: Topic) => boolean,
): Topic[] {
  const store = getSampleStore();
  const gone = store.topics.filter(matches);
  if (gone.length === 0) return [];
  const { topics, decks, quizzes, stamps } = store;
  const goneIds = new Set(gone.map((topic) => topic.id));
  const goneDecks = decks.filter((deck) => goneIds.has(deck.topicId));
  const goneQuizzes = quizzes.filter((quiz) => goneIds.has(quiz.topicId));
  const deleted = (entity: string, record: { id: string }) =>
    // Staff Activity keeps every value the delete removes (spec, Phase 2 → Deleting).
    activityRecord(actor, now, entity, record.id, "delete", record, null);

  try {
    store.decks = decks.filter((deck) => !goneIds.has(deck.topicId));
    store.quizzes = quizzes.filter((quiz) => !goneIds.has(quiz.topicId));
    store.topics = topics.filter((topic) => !goneIds.has(topic.id));
    const kept = { ...stamps };
    for (const quiz of goneQuizzes) delete kept[quizRecordOf(quiz.id)];
    for (const topic of gone) delete kept[topicRecordOf(topic.id)];
    store.stamps = kept;
    store.staffActivity = [
      ...store.staffActivity,
      ...goneDecks.map((deck) => deleted("deck", deck)),
      ...goneQuizzes.map((quiz) => deleted("quiz", quiz)),
      ...gone.map((topic) => deleted("topic", topic)),
    ];
  } catch (error) {
    Object.assign(store, { topics, decks, quizzes, stamps });
    throw error;
  }
  // The database arm's counts mean its own cascade does this: there, deleting
  // a deck or quiz takes these rows with it, and the store hasn't loaded them.
  if (!store.itemCounts) {
    const deckIds = new Set(goneDecks.map((deck) => deck.id));
    const quizIds = new Set(goneQuizzes.map((quiz) => quiz.id));
    store.deckPositions = store.deckPositions.filter(({ deckId }) => !deckIds.has(deckId));
    store.questions = store.questions.filter(({ quizId }) => !quizIds.has(quizId));
    store.quizAttempts = store.quizAttempts.filter(({ quizId }) => !quizIds.has(quizId));
  }
  return structuredClone(gone);
}
