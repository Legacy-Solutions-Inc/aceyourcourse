import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sampleTopicId } from "@/services/mock/content";
import { sampleUserId } from "@/services/mock/members";

import { ADMIN_ARMS } from "../../test/admin-arms";
import { sampleActor, withUnusedExam } from "../../test/admin-inputs";

// The Admin seam's Topics (spec, Phase 3 planning decisions → Topics editor;
// story 133n), run against every arm: each Subject's Topics list, where any
// Staff User adds, renames, moves and deletes Topics, and the Topic content
// that blocks deleting an Exam or Subject. Content is what's in a deck or
// quiz, not its record: one with no cards or questions counts as empty. The
// sample data's CE Topics: MSTC has Simple Curves (a deck, quiz and Reviewer
// PDF), Spiral Curves, Surveying (empty) and Algebra (a Hidden deck only);
// HPGE has three; PSAD none. Its decks and quizzes start with nothing in them.
const BOOT = new Date("2026-11-17T03:42:00.000Z");
const LATER = new Date(BOOT.getTime() + 60_000);

const OWNER = sampleActor("owner");
const EDITOR = sampleActor("editor");

const topic = (name: string, subject = "MSTC") => sampleTopicId("CE", subject, name);
const SIMPLE_CURVES = topic("Simple Curves");
const SPIRAL_CURVES = topic("Spiral Curves");
const SURVEYING = topic("Surveying");
const ALGEBRA = topic("Algebra");
const UNKNOWN = "3f1a5c2e-9b7d-4e6f-8a1b-2c3d4e5f6a7b";

const EMPTY = { deck: null, quiz: null, reviewerPdf: null };

describe.each(ADMIN_ARMS)("Admin seam: Topics ($name)", (arm) => {
  const { seam } = arm;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(BOOT);
    await arm.reset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** The names of MSTC's Topics, in order. */
  async function mstcNames() {
    const list = await seam.listTopicsForAdmin(EDITOR, "CE", "MSTC");
    return list?.topics.map((t) => [t.position, t.name]);
  }

  /** An Editor adds a card to a Topic, which makes its deck when it has none. Gives the card's id. */
  async function addCard(topicId: string): Promise<string> {
    const card = await seam.createCard(EDITOR, {
      topic: topicId,
      front: "Front",
      back: "Back",
      note: "",
    });
    if (!card.ok) throw new Error(`The card wasn't made: ${JSON.stringify(card)}`);
    return card.value.id;
  }

  /** An Editor adds a question to a Topic, which makes its quiz when it has none. Gives its id. */
  async function addQuestion(topicId: string): Promise<string> {
    const question = await seam.createQuestion(EDITOR, {
      topic: topicId,
      question: "Degree of curve?",
      choices: { A: "Right", B: "Wrong", C: "Wrong too", D: "Not this" },
      correct: "A",
      explanation: "Because.",
      figure: null,
    });
    if (!question.ok) throw new Error(`The question wasn't made: ${JSON.stringify(question)}`);
    return question.value.id;
  }

  /** Gives a Topic a deck whose every card was deleted. Gives the deck's id. */
  async function emptiedDeck(topicId: string): Promise<string> {
    const cards = [await addCard(topicId), await addCard(topicId)];
    for (const id of cards) expect(await seam.deleteCard(EDITOR, id)).toMatchObject({ ok: true });
    const deckId = (await seam.getDeckForAdmin(EDITOR, topicId))?.deck?.id;
    if (!deckId) throw new Error("The deck's record should still be there");
    return deckId;
  }

  /** Gives a Topic a quiz whose every question was removed. Gives the quiz's id. */
  async function emptiedQuiz(topicId: string): Promise<string> {
    const id = await addQuestion(topicId);
    expect(await seam.deleteQuestion(EDITOR, id)).toMatchObject({ ok: true });
    const quizId = (await seam.getQuizForAdmin(EDITOR, topicId))?.quiz?.id;
    if (!quizId) throw new Error("The quiz's record should still be there");
    return quizId;
  }

  describe("listTopicsForAdmin", () => {
    it("gives a Subject's Topics in order, each with what it holds and why it can't be deleted", async () => {
      await addCard(SIMPLE_CURVES);
      await addQuestion(SIMPLE_CURVES);
      await addCard(ALGEBRA);
      const list = await seam.listTopicsForAdmin(EDITOR, "CE", "MSTC");

      expect(list?.exam).toEqual({ code: "CE", board: "CELE", name: "Civil Engineering" });
      expect(list?.subject).toEqual({
        code: "MSTC",
        name: "Mathematics, Surveying & Transportation Engineering",
      });
      expect(list?.topics).toEqual([
        {
          id: SIMPLE_CURVES,
          name: "Simple Curves",
          position: 1,
          content: { deck: "visible", quiz: "visible", reviewerPdf: "published" },
          deleteBlocker:
            "It has a deck, a quiz and a Reviewer PDF. Only an empty Topic can be deleted.",
          stamp: { savedAt: BOOT.toISOString(), savedBy: null },
        },
        expect.objectContaining({
          id: SPIRAL_CURVES,
          position: 2,
          // Its deck has no cards and its quiz no questions, so neither is content.
          content: { deck: null, quiz: null, reviewerPdf: "draft" },
          deleteBlocker: "It has a Reviewer PDF. Only an empty Topic can be deleted.",
        }),
        expect.objectContaining({
          id: SURVEYING,
          position: 3,
          content: EMPTY,
          deleteBlocker: null,
        }),
        expect.objectContaining({
          id: ALGEBRA,
          position: 4,
          content: { deck: "hidden", quiz: null, reviewerPdf: null },
          deleteBlocker: "It has a deck. Only an empty Topic can be deleted.",
        }),
      ]);
    });

    it("lists a Topic emptied of its cards and questions as empty", async () => {
      await emptiedDeck(SURVEYING);
      await emptiedQuiz(SURVEYING);
      const list = await seam.listTopicsForAdmin(EDITOR, "CE", "MSTC");
      expect(list?.topics[2]).toMatchObject({
        id: SURVEYING,
        content: EMPTY,
        deleteBlocker: null,
      });
    });

    it("reads the codes whatever their case", async () => {
      expect(await seam.listTopicsForAdmin(EDITOR, "ce", "mstc")).toEqual(
        await seam.listTopicsForAdmin(EDITOR, "CE", "MSTC"),
      );
    });

    it("gives a Subject with no Topics an empty list", async () => {
      expect(await seam.listTopicsForAdmin(OWNER, "CE", "PSAD")).toMatchObject({ topics: [] });
    });

    it.each([
      ["an unknown Exam", "XX", "MSTC"],
      ["another Exam's Subject", "ME", "MSTC"],
      ["an unknown Subject", "CE", "NOPE"],
    ])("gives nothing for %s", async (_case, exam, subject) => {
      expect(await seam.listTopicsForAdmin(EDITOR, exam, subject)).toBeNull();
    });
  });

  describe("createTopic", () => {
    it("adds an empty Topic last in its Subject, its name trimmed, for an Editor", async () => {
      vi.setSystemTime(LATER);
      const result = await seam.createTopic(EDITOR, {
        exam: "ce",
        subject: "mstc",
        name: "  Transportation   Engineering ",
      });

      expect(result).toMatchObject({
        ok: true,
        value: {
          name: "Transportation Engineering",
          position: 5,
          content: EMPTY,
          deleteBlocker: null,
        },
        tags: [],
      });
      expect(await mstcNames()).toEqual([
        [1, "Simple Curves"],
        [2, "Spiral Curves"],
        [3, "Surveying"],
        [4, "Algebra"],
        [5, "Transportation Engineering"],
      ]);
      const id = result.ok ? result.value.id : "";
      expect(await arm.staffActivity()).toEqual([
        {
          id: expect.any(String),
          at: LATER.toISOString(),
          actor: { email: EDITOR.email, name: EDITOR.name },
          entity: "topic",
          entityId: id,
          action: "add",
          before: null,
          after: {
            id,
            examCode: "CE",
            subjectCode: "MSTC",
            name: "Transportation Engineering",
            position: 5,
          },
        },
      ]);
    });

    it("adds the first Topic of a Subject with none", async () => {
      await seam.createTopic(OWNER, { exam: "CE", subject: "PSAD", name: "Steel Design" });
      expect(await seam.listTopicsForAdmin(OWNER, "CE", "PSAD")).toMatchObject({
        topics: [{ name: "Steel Design", position: 1 }],
      });
    });

    it("refuses a name already in the Subject, ignoring case, and adds nothing", async () => {
      expect(
        await seam.createTopic(EDITOR, { exam: "CE", subject: "MSTC", name: "simple CURVES" }),
      ).toEqual({
        ok: false,
        error: {
          kind: "invalid",
          fieldErrors: { name: ["MSTC ALREADY HAS A TOPIC CALLED “simple CURVES”"] },
        },
      });
      expect(await mstcNames()).toHaveLength(4);
      expect(await arm.staffActivity()).toEqual([]);
    });

    it("allows a name another Subject uses", async () => {
      const result = await seam.createTopic(EDITOR, {
        exam: "CE",
        subject: "HPGE",
        name: "Simple Curves",
      });
      expect(result).toMatchObject({ ok: true, value: { name: "Simple Curves" } });
    });

    it.each([
      ["a blank name", "   ", "ENTER THE TOPIC’S NAME"],
      ["a name over 120 characters", "x".repeat(121), "KEEP IT TO 120 CHARACTERS"],
    ])("refuses %s", async (_case, name, message) => {
      expect(await seam.createTopic(EDITOR, { exam: "CE", subject: "MSTC", name })).toMatchObject({
        ok: false,
        error: { kind: "invalid", fieldErrors: { name: [message] } },
      });
      expect(await arm.staffActivity()).toEqual([]);
    });

    it("accepts a name of exactly 120 characters", async () => {
      const name = "x".repeat(120);
      expect(await seam.createTopic(EDITOR, { exam: "CE", subject: "MSTC", name })).toMatchObject({
        ok: true,
        value: { name },
      });
    });

    it("answers not-found for a Subject that isn't in the catalogue", async () => {
      expect(
        await seam.createTopic(EDITOR, { exam: "CE", subject: "NOPE", name: "Statics" }),
      ).toEqual({ ok: false, error: { kind: "not-found" } });
    });
  });

  describe("renameTopic", () => {
    it("renames a Topic, keeping its id and place, and stamps the save", async () => {
      vi.setSystemTime(LATER);
      const result = await seam.renameTopic(
        EDITOR,
        { id: SURVEYING, name: "Surveying & Leveling" },
        { savedAt: BOOT.toISOString() },
      );

      expect(result).toMatchObject({
        ok: true,
        value: {
          id: SURVEYING,
          name: "Surveying & Leveling",
          position: 3,
          stamp: { savedAt: LATER.toISOString(), savedBy: EDITOR.name },
        },
        tags: [],
      });
      expect(await mstcNames()).toContainEqual([3, "Surveying & Leveling"]);
      expect(await arm.staffActivity()).toMatchObject([
        {
          entity: "topic",
          entityId: SURVEYING,
          action: "rename",
          before: { name: "Surveying" },
          after: { name: "Surveying & Leveling" },
        },
      ]);
    });

    it("answers conflict when the name was saved after the editor opened it", async () => {
      vi.setSystemTime(LATER);
      await seam.renameTopic(OWNER, { id: SURVEYING, name: "Leveling" });

      expect(
        await seam.renameTopic(
          EDITOR,
          { id: SURVEYING, name: "Route Surveying" },
          { savedAt: BOOT.toISOString() },
        ),
      ).toEqual({
        ok: false,
        error: { kind: "conflict", savedBy: OWNER.name, savedAt: LATER.toISOString() },
      });
      expect(await mstcNames()).toContainEqual([3, "Leveling"]);
    });

    it("refuses another Topic's name in the Subject, ignoring case", async () => {
      expect(await seam.renameTopic(EDITOR, { id: SURVEYING, name: "ALGEBRA" })).toMatchObject({
        ok: false,
        error: {
          kind: "invalid",
          fieldErrors: { name: ["MSTC ALREADY HAS A TOPIC CALLED “ALGEBRA”"] },
        },
      });
      expect(await arm.staffActivity()).toEqual([]);
    });

    it("allows a change of case to the Topic's own name", async () => {
      expect(await seam.renameTopic(EDITOR, { id: SURVEYING, name: "SURVEYING" })).toMatchObject({
        ok: true,
        value: { name: "SURVEYING" },
      });
    });

    it("answers not-found for a Topic that's gone, and refuses an id that isn't one", async () => {
      expect(await seam.renameTopic(EDITOR, { id: UNKNOWN, name: "Statics" })).toEqual({
        ok: false,
        error: { kind: "not-found" },
      });
      expect(await seam.renameTopic(EDITOR, { id: "surveying", name: "Statics" })).toMatchObject({
        ok: false,
        error: { kind: "invalid" },
      });
    });
  });

  describe("moveTopic", () => {
    it("moves a Topic one place later, and gives the Subject's new order", async () => {
      vi.setSystemTime(LATER);
      expect(await seam.moveTopic(EDITOR, SIMPLE_CURVES, "down")).toEqual({
        ok: true,
        value: [SPIRAL_CURVES, SIMPLE_CURVES, SURVEYING, ALGEBRA],
        tags: [],
      });
      expect(await mstcNames()).toEqual([
        [1, "Spiral Curves"],
        [2, "Simple Curves"],
        [3, "Surveying"],
        [4, "Algebra"],
      ]);
      expect(await arm.staffActivity()).toMatchObject([
        {
          entity: "topic",
          entityId: SIMPLE_CURVES,
          action: "move",
          before: [SIMPLE_CURVES, SPIRAL_CURVES, SURVEYING, ALGEBRA],
          after: [SPIRAL_CURVES, SIMPLE_CURVES, SURVEYING, ALGEBRA],
        },
      ]);
    });

    it("moves a Topic one place earlier", async () => {
      await seam.moveTopic(OWNER, ALGEBRA, "up");
      expect(await mstcNames()).toEqual([
        [1, "Simple Curves"],
        [2, "Spiral Curves"],
        [3, "Algebra"],
        [4, "Surveying"],
      ]);
    });

    it.each([
      ["the first up", SIMPLE_CURVES, "up", "IT’S ALREADY FIRST IN ITS SUBJECT"],
      ["the last down", ALGEBRA, "down", "IT’S ALREADY LAST IN ITS SUBJECT"],
    ] as const)("refuses to move %s", async (_case, id, direction, formError) => {
      expect(await seam.moveTopic(EDITOR, id, direction)).toEqual({
        ok: false,
        error: { kind: "invalid", fieldErrors: {}, formError },
      });
      expect(await arm.staffActivity()).toEqual([]);
    });

    it("answers not-found for a Topic that's gone", async () => {
      expect(await seam.moveTopic(EDITOR, UNKNOWN, "up")).toEqual({
        ok: false,
        error: { kind: "not-found" },
      });
    });
  });

  describe("deleteTopic", () => {
    it("deletes an empty Topic, closes the gap, and keeps its values in Staff Activity", async () => {
      expect(await seam.deleteTopic(EDITOR, SURVEYING)).toEqual({
        ok: true,
        value: {
          id: SURVEYING,
          examCode: "CE",
          subjectCode: "MSTC",
          name: "Surveying",
          position: 3,
        },
        tags: [],
      });
      expect(await mstcNames()).toEqual([
        [1, "Simple Curves"],
        [2, "Spiral Curves"],
        [3, "Algebra"],
      ]);
      expect(await arm.staffActivity()).toMatchObject([
        { entity: "topic", entityId: SURVEYING, action: "delete", after: null },
      ]);
    });

    it("deletes a Topic whose cards were all deleted, with its deck, each in Staff Activity", async () => {
      const deckId = await emptiedDeck(SURVEYING);
      const before = (await arm.staffActivity()).length;

      expect(await seam.deleteTopic(EDITOR, SURVEYING)).toMatchObject({ ok: true });

      expect(await mstcNames()).toEqual([
        [1, "Simple Curves"],
        [2, "Spiral Curves"],
        [3, "Algebra"],
      ]);
      expect(await seam.setDeckVisibility(EDITOR, deckId, false)).toEqual({
        ok: false,
        error: { kind: "not-found" },
      });
      expect((await arm.staffActivity()).slice(before)).toMatchObject([
        {
          actor: { email: EDITOR.email, name: EDITOR.name },
          entity: "deck",
          entityId: deckId,
          action: "delete",
          before: { id: deckId, topicId: SURVEYING, visibility: "hidden", freePreview: false },
          after: null,
        },
        { entity: "topic", entityId: SURVEYING, action: "delete", after: null },
      ]);
    });

    it("deletes a Topic whose questions were all removed, with its quiz, those questions and its attempts", async () => {
      const questionId = await addQuestion(SURVEYING);
      const quizId = (await seam.getQuizForAdmin(EDITOR, SURVEYING))?.quiz?.id ?? "";
      expect(await seam.setQuizVisibility(EDITOR, quizId, true)).toMatchObject({ ok: true });
      const userId = sampleUserId("tester@example.com");
      await arm.member.getOrCreateMember({
        userId,
        email: "tester@example.com",
        name: "Tess Tester",
      });
      expect(
        await arm.member.submitQuiz(
          userId,
          {
            attemptId: "5b0c1c53-5a3e-4f6f-9d0e-7a1f0c2b9e11",
            quizId,
            answers: [{ questionId, choice: "A" }],
          },
          {
            gate: "open",
            device: "active",
            activeStaff: false,
            passes: [{ examCode: "CE", endsAt: "2027-11-17T00:00:00.000Z" }],
            now: BOOT,
          },
        ),
      ).toMatchObject({ ok: true });
      expect(await seam.deleteQuestion(EDITOR, questionId)).toMatchObject({ ok: true });
      // The emptied quiz still holds its removed question and the Member's attempt.
      expect((await arm.questions()).map((q) => q.id)).toEqual([questionId]);
      expect((await arm.memberRecords(userId)).quizAttempts).toBe(1);
      const before = (await arm.staffActivity()).length;

      expect(await seam.deleteTopic(EDITOR, SURVEYING)).toMatchObject({ ok: true });

      expect(await mstcNames()).toHaveLength(3);
      expect((await arm.quizzes()).map((quiz) => quiz.id)).not.toContain(quizId);
      expect(await arm.questions()).toEqual([]);
      expect((await arm.memberRecords(userId)).quizAttempts).toBe(0);
      expect((await arm.staffActivity()).slice(before)).toMatchObject([
        {
          entity: "quiz",
          entityId: quizId,
          action: "delete",
          before: { id: quizId, topicId: SURVEYING, visibility: "hidden" },
          after: null,
        },
        { entity: "topic", entityId: SURVEYING, action: "delete", after: null },
      ]);
    });

    it("deletes nothing when the delete fails partway", async () => {
      const deckId = await emptiedDeck(SURVEYING);
      const quizId = await emptiedQuiz(SURVEYING);
      const restore = await arm.breakStaffActivity();
      try {
        await expect(seam.deleteTopic(EDITOR, SURVEYING)).rejects.toThrow();
      } finally {
        await restore();
      }
      expect(await mstcNames()).toContainEqual([3, "Surveying"]);
      expect((await seam.getDeckForAdmin(EDITOR, SURVEYING))?.deck?.id).toBe(deckId);
      expect((await seam.getQuizForAdmin(EDITOR, SURVEYING))?.quiz?.id).toBe(quizId);
      expect(await arm.questions()).toHaveLength(1);
    });

    it.each([
      ["1 card", "deck", "It has a deck. Only an empty Topic can be deleted."],
      ["1 question", "quiz", "It has a quiz. Only an empty Topic can be deleted."],
      [
        "a Reviewer PDF",
        "reviewer-pdf",
        "It has a Reviewer PDF. Only an empty Topic can be deleted.",
      ],
    ] as const)("refuses a Topic with %s, and deletes nothing", async (_case, kind, formError) => {
      // Content in one kind only: the others' empty records don't let it go.
      if (kind !== "deck") await emptiedDeck(SURVEYING);
      if (kind !== "quiz") await emptiedQuiz(SURVEYING);
      if (kind === "deck") await addCard(SURVEYING);
      else if (kind === "quiz") await addQuestion(SURVEYING);
      else await arm.putContent(kind, SURVEYING);
      const before = await arm.staffActivity();
      const deck = await seam.getDeckForAdmin(EDITOR, SURVEYING);
      const quiz = await seam.getQuizForAdmin(EDITOR, SURVEYING);

      expect(await seam.deleteTopic(EDITOR, SURVEYING)).toEqual({
        ok: false,
        error: { kind: "invalid", fieldErrors: {}, formError },
      });

      expect(await mstcNames()).toHaveLength(4);
      expect(await seam.getDeckForAdmin(EDITOR, SURVEYING)).toEqual(deck);
      expect(await seam.getQuizForAdmin(EDITOR, SURVEYING)).toEqual(quiz);
      expect(await arm.staffActivity()).toEqual(before);
    });

    it("refuses a Topic with a deck, quiz and Reviewer PDF, naming each", async () => {
      await addCard(SIMPLE_CURVES);
      await addQuestion(SIMPLE_CURVES);
      expect(await seam.deleteTopic(EDITOR, SIMPLE_CURVES)).toEqual({
        ok: false,
        error: {
          kind: "invalid",
          fieldErrors: {},
          formError:
            "It has a deck, a quiz and a Reviewer PDF. Only an empty Topic can be deleted.",
        },
      });
      expect(await mstcNames()).toHaveLength(4);
    });

    it("refuses a Topic that was given content after the list was read", async () => {
      await arm.putContent("quiz", SURVEYING);
      expect(await seam.deleteTopic(EDITOR, SURVEYING)).toMatchObject({
        ok: false,
        error: { formError: "It has a quiz. Only an empty Topic can be deleted." },
      });
    });

    it("answers not-found for a Topic that's gone", async () => {
      expect(await seam.deleteTopic(EDITOR, UNKNOWN)).toEqual({
        ok: false,
        error: { kind: "not-found" },
      });
    });
  });

  describe("Topic content and deleting Exams and Subjects", () => {
    /** CHE (PCHEM and THERMO, no Products), with an empty THERMO Topic. */
    async function cheWithTopic() {
      await arm.reset(withUnusedExam);
      const made = await seam.createTopic(OWNER, {
        exam: "CHE",
        subject: "THERMO",
        name: "Entropy",
      });
      if (!made.ok) throw new Error("The Topic wasn't made");
      return made.value.id;
    }

    it("gives the Exam page the content each Subject's Topics hold, Hidden and Draft included, and no empty decks or quizzes", async () => {
      await addCard(SIMPLE_CURVES);
      await addQuestion(SIMPLE_CURVES);
      await addCard(ALGEBRA);
      const page = await seam.getExamPageForAdmin(EDITOR, "CE");
      expect(page?.subjectContent).toEqual({
        MSTC: { decks: 2, quizzes: 1, reviewerPdfs: 2 },
        HPGE: { decks: 0, quizzes: 0, reviewerPdfs: 1 },
        PSAD: { decks: 0, quizzes: 0, reviewerPdfs: 0 },
      });
      expect(page?.content).toEqual({ decks: 2, quizzes: 1, reviewerPdfs: 3 });
    });

    it("deletes a Subject whose Topics are empty, with its Topics, each in Staff Activity", async () => {
      const id = await cheWithTopic();
      expect(await seam.deleteSubject(OWNER, "CHE", "THERMO")).toMatchObject({ ok: true });
      expect(await seam.listTopicsForAdmin(OWNER, "CHE", "THERMO")).toBeNull();
      expect(await arm.staffActivity()).toContainEqual(
        expect.objectContaining({
          entity: "topic",
          entityId: id,
          action: "delete",
          before: expect.objectContaining({ name: "Entropy" }),
          after: null,
        }),
      );

      // Adding the Subject back brings no Topic back.
      await seam.addSubject(OWNER, "CHE", { code: "THERMO", name: "Thermodynamics" });
      expect(await seam.listTopicsForAdmin(OWNER, "CHE", "THERMO")).toMatchObject({ topics: [] });
    });

    it.each([
      ["Subject", () => seam.deleteSubject(OWNER, "CHE", "THERMO")],
      ["Exam", () => seam.deleteExam(OWNER, "CHE")],
    ])(
      "deletes an empty %s, whose decks and quizzes hold nothing, with them, each in Staff Activity",
      async (_case, remove) => {
        const id = await cheWithTopic();
        const deckId = await emptiedDeck(id);
        const quizId = await emptiedQuiz(id);

        expect(await remove()).toMatchObject({ ok: true });

        expect(await seam.listTopicsForAdmin(OWNER, "CHE", "THERMO")).toBeNull();
        expect((await arm.quizzes()).map((quiz) => quiz.id)).not.toContain(quizId);
        expect(await arm.questions()).toEqual([]);
        const deleted = (await arm.staffActivity()).filter(
          ({ entity, action }) => entity !== "exam" && action === "delete",
        );
        expect(deleted.slice(-3)).toMatchObject([
          { entity: "deck", entityId: deckId, after: null },
          { entity: "quiz", entityId: quizId, after: null },
          { entity: "topic", entityId: id, after: null },
        ]);
      },
    );

    it("refuses to delete a Subject whose Topics hold content, saying what", async () => {
      const id = await cheWithTopic();
      await arm.putContent("deck", id);

      expect(await seam.deleteSubject(OWNER, "CHE", "THERMO")).toEqual({
        ok: false,
        error: {
          kind: "invalid",
          fieldErrors: {},
          formError: "THERMO has Member App content: 1 deck. Delete it first.",
        },
      });
      expect(await seam.listTopicsForAdmin(OWNER, "CHE", "THERMO")).toMatchObject({
        topics: [{ id }],
      });
    });

    it("refuses to delete an Exam whose Topics hold content, saying what", async () => {
      const id = await cheWithTopic();
      await arm.putContent("reviewer-pdf", id);

      expect(await seam.deleteExam(OWNER, "CHE")).toEqual({
        ok: false,
        error: {
          kind: "invalid",
          fieldErrors: {},
          formError: "CHE has Member App content: 1 Reviewer PDF. Delete it first.",
        },
      });
      expect(await seam.getExamPageForAdmin(OWNER, "CHE")).toMatchObject({
        content: { decks: 0, quizzes: 0, reviewerPdfs: 1 },
        subjectContent: { THERMO: { reviewerPdfs: 1 }, PCHEM: { reviewerPdfs: 0 } },
      });
    });

    it("deletes an Exam whose Topics are empty, with its Topics, each in Staff Activity", async () => {
      const id = await cheWithTopic();
      expect(await seam.deleteExam(OWNER, "CHE")).toMatchObject({ ok: true });
      expect(await seam.listTopicsForAdmin(OWNER, "CHE", "THERMO")).toBeNull();
      expect(await arm.staffActivity()).toContainEqual(
        expect.objectContaining({ entity: "topic", entityId: id, action: "delete" }),
      );
    });
  });
});
