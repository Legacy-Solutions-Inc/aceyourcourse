import type { Card, Question } from "@/services/content.types";

/**
 * Pure: a Hidden deck or quiz, or a Draft Reviewer PDF, for a Topic: what a
 * later ticket's import or upload makes, for the tests that need a Topic
 * with content before those tickets exist.
 */
export function newContent(topicId: string) {
  return {
    id: crypto.randomUUID(),
    topicId,
    visibility: "hidden" as const,
    status: "draft" as const,
    freePreview: false,
  };
}

/** Pure: the one card that makes a test's new deck real content. */
export const newCard = (deckId: string): Card => ({
  id: crypto.randomUUID(),
  deckId,
  position: 1,
  front: "Front",
  back: "Back",
  note: null,
  image: null,
});

/** Pure: the one question that makes a test's new quiz real content. */
export const newQuestion = (quizId: string): Question => ({
  id: crypto.randomUUID(),
  quizId,
  position: 1,
  question: "Degree of curve?",
  choices: { A: "Right", B: "Wrong", C: "Wrong too", D: "Not this" },
  correct: "A",
  explanation: "Because.",
  figure: null,
  removedAt: null,
});
