import "server-only";

import { and, asc, count, desc, eq, getTableColumns, inArray, isNull, type SQL } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";

import { type AdminPart, adminWriteLock } from "@/lib/db/admin-locks";
import { getDb } from "@/lib/db/client";
import type { Database } from "@/lib/db/connect";
import { asDatabaseError, postgresErrorCode } from "@/lib/db/errors";
import { diffRows } from "@/lib/db/row-diff";
import * as schema from "@/lib/db/schema";
import { isStorageConfigured } from "@/lib/supabase/admin";
import type { AdminService } from "@/services/admin";
import {
  alreadyAnExam,
  alreadyATopic,
  newExamCodeOf,
  newTopicFormSchema,
  staffEmailSchema,
  typedCode,
} from "@/services/admin.schema";
import {
  type BetaTesterRow,
  betaTestersFromRows,
  betaTesterToRow,
  deniedSignInFromRow,
  deniedSignInToRow,
  SEEDED_RECORD,
  staffActivityToRow,
  staffFromRows,
  type StaffRow,
  staffToRows,
  stampsFromRows,
  stampsToRows,
} from "@/services/admin.rows";
import type {
  AdminResult,
  BetaTester,
  DeniedSignIn,
  Invite,
  RecordStamp,
  StaffMember,
} from "@/services/admin.types";
import {
  confirmCardImport,
  confirmQuizImport,
  planCardImport,
  planQuizImport,
} from "@/services/admin.content-import.db";
import * as deckEditor from "@/services/admin.deck.db";
import * as quizEditor from "@/services/admin.quiz.db";
import * as reviewerPdfs from "@/services/admin.reviewer-pdfs.db";
import * as users from "@/services/admin.users.db";
import * as passes from "@/services/admin.access-passes.db";
import * as courseGifts from "@/services/admin.course-gifts.db";
import * as privacy from "@/services/admin.privacy-requests.db";
import * as plans from "@/services/admin.plans.db";
import * as orders from "@/services/admin.orders.db";
import * as sales from "@/services/admin.sales.db";
import * as staffActivity from "@/services/admin.staff-activity.db";
import * as refusedSignIns from "@/services/admin.refused-sign-ins.db";
import * as courseBuilder from "@/services/admin.courses.db";
import { courseFromRow } from "@/services/courses.rows";
import type { Course } from "@/services/courses.types";
import * as sampleArm from "@/services/admin.mock";
import { type CatalogueRows, catalogueFromRows, catalogueToRows } from "@/services/catalogue.rows";
import type { CatalogueSeed } from "@/services/catalogue.schema";
import { type ContentRows, contentFromRows, contentToRows } from "@/services/content.rows";
import type { ContentItemCounts, ContentRecords } from "@/services/content.types";
import { ALREADY_A_BETA_TESTER } from "@/services/mock/admin/beta-testers";
import { ALREADY_ON_LIST } from "@/services/mock/admin/staff";
import { getSampleStore, type SampleStore, withStandInStore } from "@/services/mock/sample-store";
import { imagesRemoved, storageArm, uploadPathsIn } from "@/services/uploads.storage";
import type { UploadLookup } from "@/services/uploads.types";

// ─────────────────────────────────────────────────────────────────────────────
// The Admin seam on Postgres (ticket 15), selected by src/services/admin.ts
// when DATABASE_URL is set. It applies the sample arm's own rules: each call
// runs in one transaction, which
//   1. takes the write lock of each part it loads, for a write, so writes to
//      the same part run one at a time,
//   2. loads what the call needs (the catalogue and its save stamps, the
//      Member App's Topics and their content, the staff list, or the Beta
//      Tester list) into a store shaped like the sample data,
//   3. runs the sample arm's area code over that store (withStandInStore), so
//      the role check, validation, conflict check and rules are the same code
//      in both arms, and
//   4. writes back only the rows the call changed, then its Staff Activity.
// A failure at any step rolls back every row, Staff Activity included. The
// conflict check runs twice: against the stamp the call loaded, and again in
// the database, where a stamp is only updated if it still holds that value.
// Drizzle bypasses RLS, so authorisation is the seam's role check and the
// Staff Guard (coding standards §3).
//
// With Storage (ticket 17), a catalogue write first asks Storage which of the
// upload paths it sends have their file, before its transaction opens, so the
// save resolves them as the sample arm resolves its own uploads. Once the
// transaction commits, the files of the images the save stopped using are
// deleted: removed photos, a deleted Product's photos, a replaced share
// image. A failed delete is logged, and the save still succeeds.
// ─────────────────────────────────────────────────────────────────────────────

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/**
 * What a call reads (src/lib/db/admin-locks.ts). A call that reads both the
 * catalogue and the content lists them in that order, so their locks are
 * always taken in the same order.
 */
type Part = AdminPart;

const CATALOGUE: readonly Part[] = ["catalogue"];

/** Postgres's SQLSTATE for a unique key refusing a row. */
const UNIQUE_VIOLATION = "23505";
/** Postgres's SQLSTATE for a foreign key refusing a change, such as deleting a row still referenced. */
const FOREIGN_KEY_VIOLATION = "23503";

/** A stamp changed in the database after the call read it. */
class StaleStampError extends Error {
  constructor(readonly record: string) {
    super(`The stamp of "${record}" changed while saving.`);
  }
}

// ── Loading ─────────────────────────────────────────────────────────────────

async function readCatalogueRows(tx: Transaction): Promise<CatalogueRows> {
  return {
    exams: await tx.select().from(schema.exams),
    subjects: await tx.select().from(schema.subjects),
    products: await tx.select().from(schema.products),
    productSubjects: await tx.select().from(schema.productSubjects),
    productVariations: await tx.select().from(schema.productVariations),
    productPhotos: await tx.select().from(schema.productPhotos),
    productListings: await tx.select().from(schema.productListings),
    reviews: await tx.select().from(schema.reviews),
    faqs: await tx.select().from(schema.faqs),
    examPages: await tx.select().from(schema.examPages),
    sitePages: await tx.select().from(schema.sitePages),
    websiteSettings: await tx.select().from(schema.websiteSettings),
    announcementMessages: await tx.select().from(schema.announcementMessages),
    promoBanner: await tx.select().from(schema.promoBanner),
  };
}

async function readContentRows(tx: Transaction): Promise<ContentRows> {
  return {
    topics: await tx.select().from(schema.topics),
    decks: await tx.select().from(schema.decks),
    quizzes: await tx.select().from(schema.quizzes),
    reviewerPdfs: await tx.select().from(schema.reviewerPdfs),
  };
}

/**
 * How many cards each deck has, and how many questions are still in each
 * quiz: whether each is real content, without loading the items.
 */
async function readItemCounts(tx: Transaction): Promise<ContentItemCounts> {
  const { cards, questions } = schema;
  const cardCounts = await tx
    .select({ id: cards.deckId, items: count() })
    .from(cards)
    .groupBy(cards.deckId);
  const questionCounts = await tx
    .select({ id: questions.quizId, items: count() })
    .from(questions)
    .where(isNull(questions.removedAt))
    .groupBy(questions.quizId);
  const byId = (rows: { id: string; items: number }[]) =>
    Object.fromEntries(rows.map(({ id, items }) => [id, items]));
  return { cards: byId(cardCounts), questions: byId(questionCounts) };
}

/** What a call loaded: the rows as they were, and the store the sample arm's code ran over. */
interface Loaded {
  store: SampleStore;
  catalogue?: { rows: CatalogueRows; value: CatalogueSeed };
  content?: { rows: ContentRows; value: ContentRecords };
  /** How many items each deck and quiz has, loaded with the content, read only. */
  itemCounts?: ContentItemCounts;
  /**
   * The video Courses, loaded with the content, read only: an Exam or Subject
   * with one can't be deleted (Phase 5, ticket 01). The Course builder
   * (admin.courses.db.ts) reads and writes them itself.
   */
  courses?: Course[];
  /** The content as the call left it: the value loaded, or what its writes set. */
  contentNow: () => ContentRecords | undefined;
  stamps?: Record<string, RecordStamp>;
  staff?: { rows: StaffRow[]; staff: StaffMember[]; invites: Invite[] };
  betaTesters?: { rows: BetaTesterRow[]; value: BetaTester[] };
}

function notLoaded(part: string): never {
  throw new Error(`The Admin's database arm didn't load ${part} for this call.`);
}

/**
 * The store the sample arm's code runs over: the parts loaded, empty Staff
 * Activity and denied sign-ins (the call's own are appended to them), and
 * Storage's uploads when there's a lookup for them. Without Storage (database
 * tests with no secret key) the sample data's uploads stand in. A part the
 * call didn't load throws when read, rather than reading as empty and being
 * saved.
 */
async function load(
  tx: Transaction,
  parts: readonly Part[],
  uploadAt: UploadLookup | undefined,
): Promise<Loaded> {
  const sample = getSampleStore();
  const loaded: Omit<Loaded, "store" | "contentNow"> = {};
  let bootedAt = sample.bootedAt;

  if (parts.includes("catalogue")) {
    const rows = await readCatalogueRows(tx);
    loaded.catalogue = { rows, value: catalogueFromRows(rows) };
    const stamps = stampsFromRows(await tx.select().from(schema.recordStamps));
    loaded.stamps = stamps.stamps;
    bootedAt = stamps.seededAt;
  }
  if (parts.includes("content")) {
    const rows = await readContentRows(tx);
    loaded.content = { rows, value: contentFromRows(rows) };
    loaded.itemCounts = await readItemCounts(tx);
    loaded.courses = (await tx.select().from(schema.courses)).map(courseFromRow);
  }
  if (parts.includes("staff")) {
    const rows = await tx.select().from(schema.staff);
    loaded.staff = { rows, ...staffFromRows(rows) };
  }
  if (parts.includes("betaTesters")) {
    const rows = await tx.select().from(schema.betaTesters);
    loaded.betaTesters = { rows, value: betaTestersFromRows(rows) };
  }

  let catalogue = loaded.catalogue?.value;
  let stamps = loaded.stamps;
  let staff = loaded.staff?.staff;
  let invites = loaded.staff?.invites;
  let betaTesters = loaded.betaTesters?.value;
  let content = loaded.content?.value;
  const contentPart = () => content ?? notLoaded("the Member App content");
  const store: SampleStore = {
    generation: sample.generation,
    bootedAt,
    get catalogue() {
      return catalogue ?? notLoaded("the catalogue");
    },
    set catalogue(value) {
      catalogue = value;
    },
    get stamps() {
      return stamps ?? notLoaded("the save stamps");
    },
    set stamps(value) {
      stamps = value;
    },
    get staff() {
      return staff ?? notLoaded("the staff list");
    },
    set staff(value) {
      staff = value;
    },
    get invites() {
      return invites ?? notLoaded("the staff list");
    },
    set invites(value) {
      invites = value;
    },
    deniedSignIns: [],
    staffActivity: [],
    get betaTesters() {
      return betaTesters ?? notLoaded("the Beta Tester list");
    },
    set betaTesters(value) {
      betaTesters = value;
    },
    // The Member seam's database arm (member.db.ts) reads and writes Members,
    // their consent records, Target Exams and Active Devices itself.
    get members() {
      return notLoaded("the Members");
    },
    get memberConsents() {
      return notLoaded("the consent records");
    },
    get memberTargetExams() {
      return notLoaded("the Target Exams");
    },
    get selectedExams() {
      return notLoaded("the selected Target Exams");
    },
    get memberActiveDevices() {
      return notLoaded("the Active Devices");
    },
    get memberDeviceSwitches() {
      return notLoaded("the device switches");
    },
    get topics() {
      return contentPart().topics;
    },
    set topics(topics) {
      content = { ...contentPart(), topics };
    },
    get decks() {
      return contentPart().decks;
    },
    set decks(decks) {
      content = { ...contentPart(), decks };
    },
    // The card import (admin.card-import.db.ts) reads and writes a Subject's
    // cards itself, and the private bucket is Storage's.
    get cards() {
      return notLoaded("the cards");
    },
    // The card editor (admin.deck.db.ts) deletes a card's marks with it.
    get cardMarks() {
      return notLoaded("the Card Marks");
    },
    get contentFiles() {
      return notLoaded("the private content bucket");
    },
    // The Member seam reads and writes the study records itself (ticket 08).
    get studyDays() {
      return notLoaded("the Study Days");
    },
    get deckPositions() {
      return notLoaded("the deck positions");
    },
    get reviewerPageViews() {
      return notLoaded("the Reviewer PDF pages viewed");
    },
    get readerPositions() {
      return notLoaded("the Reviewer PDF reader positions");
    },
    get signedFiles() {
      return notLoaded("the signed card image URLs");
    },
    // The quiz import and the quiz screen (ticket 09) read and write the questions themselves.
    get questions() {
      return notLoaded("the questions");
    },
    get quizAttempts() {
      return notLoaded("the Quiz Attempts");
    },
    get quizzes() {
      return contentPart().quizzes;
    },
    set quizzes(quizzes) {
      content = { ...contentPart(), quizzes };
    },
    get reviewerPdfs() {
      return contentPart().reviewerPdfs;
    },
    set reviewerPdfs(reviewerPdfs) {
      content = { ...contentPart(), reviewerPdfs };
    },
    // The Reviewer PDFs screen and job (admin.reviewer-pdfs.db.ts, ticket 12)
    // read and write the uploads themselves, and their bucket is Storage's.
    get reviewerPdfUploads() {
      return notLoaded("the Reviewer PDF uploads");
    },
    get reviewerPdfFiles() {
      return notLoaded("the Reviewer PDFs bucket");
    },
    // Read only: the Course builder (admin.courses.db.ts) writes the Courses,
    // their Modules and Lessons itself.
    get courses() {
      return loaded.courses ?? notLoaded("the Courses");
    },
    get courseModules() {
      return notLoaded("the Course Modules");
    },
    get lessons() {
      return notLoaded("the Lessons");
    },
    // The Member seam reads the Course Ownerships itself (Phase 5, ticket 03).
    get courseOwnerships() {
      return notLoaded("the Course Ownerships");
    },
    // The Member seam reads and writes Lesson progress itself (Phase 5, ticket 04).
    get lessonProgress() {
      return notLoaded("the Members' Lesson progress");
    },
    // The Member seam reads the Access Passes and notices itself, and
    // admin.access-passes.db.ts grants, extends and ends them (ticket 17).
    get accessPasses() {
      return notLoaded("the Access Passes");
    },
    get accessPassGrants() {
      return notLoaded("the Access Pass grants");
    },
    get memberNotices() {
      return notLoaded("the Members' notices");
    },
    // The Member seam reads and writes the renewal dismissals itself (Phase 4, ticket 12).
    get renewalDismissals() {
      return notLoaded("the renewal dismissals");
    },
    // The Privacy Requests have their own reads (member.db.ts, admin.privacy-requests.db.ts).
    get privacyRequests() {
      return notLoaded("the Privacy Requests");
    },
    // The Member seam reads and writes the Orders itself (ticket 03).
    get orders() {
      return notLoaded("the Orders");
    },
    get nextOrderNumber() {
      return notLoaded("the Order references");
    },
    get orderStatusCheckedAt() {
      return notLoaded("the Orders' status checks");
    },
    // The Orders admin reads and writes the internal notes itself (admin.orders.db.ts).
    get orderNotes() {
      return notLoaded("the Orders' internal notes");
    },
    // The Member seam and the Orders admin read and write them themselves (ticket 08).
    get invoiceRequests() {
      return notLoaded("the Invoice Requests");
    },
    get paymentEvents() {
      return notLoaded("the PayMongo events");
    },
    // The Member seam records them, and the Orders admin reads them (ticket 09).
    get orderRefunds() {
      return notLoaded("the Orders' refunds");
    },
    // The Plans have their own reads and writes (admin.plans.db.ts). Deleting
    // an Exam drops its Plans from the sample data; here the table's cascade
    // does it, so the stand-in has none and keeps none.
    get plans() {
      return [];
    },
    set plans(_plans) {},
    // Read only: a rollback couldn't undo a change to the sample data's uploads.
    get uploads() {
      return sample.uploads;
    },
    ...(uploadAt ? { uploadAt } : {}),
    ...(loaded.itemCounts ? { itemCounts: loaded.itemCounts } : {}),
  };
  return { store, ...loaded, contentNow: () => content };
}

// ── Saving ──────────────────────────────────────────────────────────────────

type AnyRow = Record<string, unknown>;

/** A table the database arm writes rows to, and the properties of its primary key. */
interface Synced {
  table: PgTable;
  key: readonly string[];
}

/** Every Catalogue table, parents before children (as the seed writes them), with its key. */
const CATALOGUE_TABLES: readonly (Synced & { rows: keyof CatalogueRows })[] = [
  { rows: "exams", table: schema.exams, key: ["code"] },
  { rows: "subjects", table: schema.subjects, key: ["examCode", "code"] },
  { rows: "products", table: schema.products, key: ["id"] },
  { rows: "productSubjects", table: schema.productSubjects, key: ["productId", "subjectCode"] },
  { rows: "productVariations", table: schema.productVariations, key: ["productId", "position"] },
  { rows: "productPhotos", table: schema.productPhotos, key: ["productId", "position"] },
  { rows: "productListings", table: schema.productListings, key: ["productId", "marketplace"] },
  { rows: "reviews", table: schema.reviews, key: ["id"] },
  { rows: "faqs", table: schema.faqs, key: ["id"] },
  { rows: "examPages", table: schema.examPages, key: ["examCode"] },
  { rows: "sitePages", table: schema.sitePages, key: ["page"] },
  { rows: "websiteSettings", table: schema.websiteSettings, key: ["id"] },
  { rows: "announcementMessages", table: schema.announcementMessages, key: ["position"] },
  { rows: "promoBanner", table: schema.promoBanner, key: ["id"] },
];

/** The Member App's content tables, parents before children, with their keys. */
const CONTENT_TABLES: readonly (Synced & { rows: keyof ContentRows })[] = [
  { rows: "topics", table: schema.topics, key: ["id"] },
  { rows: "decks", table: schema.decks, key: ["id"] },
  { rows: "quizzes", table: schema.quizzes, key: ["id"] },
  { rows: "reviewerPdfs", table: schema.reviewerPdfs, key: ["id"] },
];

const STAFF_TABLE: Synced = { table: schema.staff, key: ["email"] };
const BETA_TESTERS_TABLE: Synced = { table: schema.betaTesters, key: ["email"] };

const keyOf =
  ({ key }: Synced) =>
  (row: AnyRow): string =>
    JSON.stringify(key.map((property) => row[property]));

/** The condition that picks `row` out of its table by its primary key. */
function byKey({ table, key }: Synced, row: AnyRow): SQL | undefined {
  const columns = getTableColumns(table);
  return and(
    ...key.map((property) => {
      const column = columns[property];
      if (!column) throw new Error(`No column "${property}" in the table.`);
      return eq(column, row[property]);
    }),
  );
}

/**
 * Writes the difference between each table's rows before and after. Deletes
 * run first, children before parents, so a cascade or a cleared reference
 * never meets a row the write removes; then updates and inserts, parents
 * before children.
 */
async function syncTables(
  tx: Transaction,
  changes: readonly { synced: Synced; before: readonly AnyRow[]; after: readonly AnyRow[] }[],
): Promise<void> {
  const diffs = changes.map(({ synced, before, after }) => ({
    synced,
    diff: diffRows(before, after, keyOf(synced)),
  }));
  for (const { synced, diff } of [...diffs].reverse()) {
    for (const row of diff.deleted) await tx.delete(synced.table).where(byKey(synced, row));
  }
  for (const { synced, diff } of diffs) {
    for (const row of diff.updated) {
      await tx.update(synced.table).set(row).where(byKey(synced, row));
    }
    if (diff.inserted.length) await tx.insert(synced.table).values(diff.inserted);
  }
}

/**
 * Saves the stamps the call changed. Each one is updated only where it still
 * holds the value the call read (the conflict check, in the database), and a
 * new one only if no other save made it first.
 */
async function saveStamps(
  tx: Transaction,
  before: Record<string, RecordStamp>,
  after: Record<string, RecordStamp>,
): Promise<void> {
  const { deleted, inserted, updated } = diffRows(
    stampsToRows(before),
    stampsToRows(after),
    (row) => String(row.record),
  );
  const { recordStamps } = schema;
  for (const row of deleted)
    await tx.delete(recordStamps).where(eq(recordStamps.record, row.record));
  for (const row of updated) {
    const previous = before[row.record];
    if (!previous) throw new StaleStampError(row.record);
    const saved = await tx
      .update(recordStamps)
      .set(row)
      .where(
        and(
          eq(recordStamps.record, row.record),
          eq(recordStamps.updatedAt, new Date(previous.savedAt)),
        ),
      )
      .returning({ record: recordStamps.record });
    if (saved.length !== 1) throw new StaleStampError(row.record);
  }
  if (inserted.length) {
    const saved = await tx
      .insert(recordStamps)
      .values(inserted)
      .onConflictDoNothing()
      .returning({ record: recordStamps.record });
    const missing = inserted.find((row) => !saved.some((s) => s.record === row.record));
    if (missing) throw new StaleStampError(missing.record);
  }
}

/** Whether the call changed each part of what it loaded. */
function changes({ store, contentNow, ...loaded }: Loaded) {
  return {
    catalogue: loaded.catalogue !== undefined && store.catalogue !== loaded.catalogue.value,
    content: loaded.content !== undefined && contentNow() !== loaded.content.value,
    stamps: loaded.stamps !== undefined && store.stamps !== loaded.stamps,
    staff:
      loaded.staff !== undefined &&
      (store.staff !== loaded.staff.staff || store.invites !== loaded.staff.invites),
    betaTesters: loaded.betaTesters !== undefined && store.betaTesters !== loaded.betaTesters.value,
    deniedSignIns: store.deniedSignIns.length > 0,
    staffActivity: store.staffActivity.length > 0,
  };
}

/** Writes back what the call changed, Staff Activity last. */
async function save(tx: Transaction, loaded: Loaded): Promise<void> {
  const { store } = loaded;
  const changed = changes(loaded);
  // The catalogue and the content in one sync, so a Topic is deleted before
  // its Subject, and a Subject is added before its Topic.
  const tables: Parameters<typeof syncTables>[1][number][] = [];
  if (changed.catalogue && loaded.catalogue) {
    const before = loaded.catalogue.rows;
    const after = catalogueToRows(store.catalogue);
    for (const synced of CATALOGUE_TABLES) {
      tables.push({ synced, before: before[synced.rows], after: after[synced.rows] });
    }
  }
  const content = loaded.contentNow();
  if (changed.content && loaded.content && content) {
    const before = loaded.content.rows;
    const after = contentToRows(content);
    for (const synced of CONTENT_TABLES) {
      tables.push({ synced, before: before[synced.rows], after: after[synced.rows] });
    }
  }
  if (tables.length > 0) await syncTables(tx, tables);
  if (changed.staff && loaded.staff) {
    await syncTables(tx, [
      { synced: STAFF_TABLE, before: loaded.staff.rows, after: staffToRows(store) },
    ]);
  }
  if (changed.betaTesters && loaded.betaTesters) {
    await syncTables(tx, [
      {
        synced: BETA_TESTERS_TABLE,
        before: loaded.betaTesters.rows,
        after: store.betaTesters.map(betaTesterToRow),
      },
    ]);
  }
  if (changed.stamps && loaded.stamps) await saveStamps(tx, loaded.stamps, store.stamps);
  if (changed.deniedSignIns) {
    await tx.insert(schema.deniedSignIns).values(store.deniedSignIns.map(deniedSignInToRow));
  }
  if (changed.staffActivity) {
    await tx.insert(schema.staffActivity).values(store.staffActivity.map(staffActivityToRow));
  }
}

// ── Running a call ──────────────────────────────────────────────────────────

/** The images a write stopped using, for Storage's clean-up once it commits. */
function imagesRemovedBy(loaded: Loaded): string[] {
  if (!changes(loaded).catalogue || !loaded.catalogue) return [];
  return imagesRemoved(loaded.catalogue.value, loaded.store.catalogue);
}

/**
 * Runs `work` in one transaction, through the steps at the top of this file.
 * `args` are the call's arguments, where a catalogue write's upload paths are.
 */
async function onDatabase<T>(
  parts: readonly Part[],
  mode: "read" | "write",
  work: () => Promise<T>,
  args: readonly unknown[] = [],
): Promise<T> {
  const storage = isStorageConfigured && mode === "write" && parts.includes("catalogue");
  // Asked before the transaction opens, so no lock waits on Storage.
  const uploadAt = storage ? await storageArm.lookupUploads(uploadPathsIn(args)) : undefined;
  let removed: string[] = [];
  let result: T;
  try {
    result = await getDb().transaction(
      async (tx) => {
        if (mode === "write")
          // Each part's write lock: writes that change the same part run one at a
          // time, so a write's checks see every write before it. The Staff
          // Guard's sign-in check (a staff write) never waits for a catalogue save.
          for (const part of parts) await tx.execute(adminWriteLock(part));
        const loaded = await load(tx, parts, uploadAt);
        const value = await withStandInStore(loaded.store, work);
        if (mode === "write") {
          await save(tx, loaded);
          removed = imagesRemovedBy(loaded);
        } else if (Object.values(changes(loaded)).some(Boolean)) {
          throw new Error("An Admin read changed the data; it must be run as a write.");
        }
        return value;
      },
      mode === "read" ? { isolationLevel: "repeatable read", accessMode: "read only" } : undefined,
    );
  } catch (error) {
    throw asDatabaseError(error);
  }
  // Committed. A failed delete is logged inside, and never fails the save.
  if (storage && removed.length > 0) await storageArm.removeImages(removed);
  return result;
}

type Call<Args extends unknown[], Result> = (...args: Args) => Promise<Result>;

const read =
  <Args extends unknown[], Result>(parts: readonly Part[], call: Call<Args, Result>) =>
  (...args: Args): Promise<Result> =>
    onDatabase(parts, "read", () => call(...args));

const write =
  <Args extends unknown[], Result>(parts: readonly Part[], call: Call<Args, Result>) =>
  (...args: Args): Promise<Result> =>
    onDatabase(parts, "write", () => call(...args), args);

/**
 * A write that saves a stamped record. Should its stamp have changed in the
 * database after the call read it, it answers conflict, with who saved it.
 */
const stampedWrite =
  <Args extends unknown[], Value>(
    call: Call<Args, AdminResult<Value>>,
    parts: readonly Part[] = CATALOGUE,
  ) =>
  async (...args: Args): Promise<AdminResult<Value>> => {
    try {
      return await onDatabase(parts, "write", () => call(...args), args);
    } catch (error) {
      if (!(error instanceof StaleStampError)) throw error;
      const { recordStamps } = schema;
      const rows = await getDb()
        .select()
        .from(recordStamps)
        .where(inArray(recordStamps.record, [error.record, SEEDED_RECORD]))
        .catch((failure: unknown) => {
          throw asDatabaseError(failure);
        });
      const { seededAt, stamps } = stampsFromRows(rows);
      const stamp = stamps[error.record] ?? { savedAt: seededAt, savedBy: null };
      return { ok: false, error: { kind: "conflict", ...stamp } };
    }
  };

// ── The seam ────────────────────────────────────────────────────────────────

/** The newest denied sign-in for an email, read straight from its table. */
async function getLatestDeniedSignIn(email: string): Promise<DeniedSignIn | null> {
  const wanted = staffEmailSchema.safeParse(email);
  if (!wanted.success) return null;
  const { deniedSignIns } = schema;
  try {
    const [row] = await getDb()
      .select()
      .from(deniedSignIns)
      .where(eq(deniedSignIns.email, wanted.data))
      // The first one recorded, of those at the newest time (as the sample arm).
      .orderBy(desc(deniedSignIns.at), asc(deniedSignIns.seq))
      .limit(1);
    return row ? deniedSignInFromRow(row) : null;
  } catch (error) {
    throw asDatabaseError(error);
  }
}

const STAFF: readonly Part[] = ["staff"];
const BETA_TESTERS: readonly Part[] = ["betaTesters"];
/**
 * The Exam pages and the Topics: an Exam page shows what Topic content
 * blocks deleting its Exam or Subjects, and a Topic belongs to a Subject.
 */
const WITH_CONTENT: readonly Part[] = ["catalogue", "content"];

/**
 * An Invite. The staff list's own check refuses an email already on it; should
 * one be added by a save that skipped the lock, the database's unique key
 * refuses it too, and that says the same, on the email field.
 */
const inviteStaff: AdminService["inviteStaff"] = async (actor, input) => {
  try {
    return await onDatabase(STAFF, "write", () => sampleArm.inviteStaff(actor, input));
  } catch (error) {
    if (postgresErrorCode(error) !== UNIQUE_VIOLATION) throw error;
    return { ok: false, error: { kind: "invalid", fieldErrors: { email: [ALREADY_ON_LIST] } } };
  }
};

/**
 * A Beta Tester. The list's own check refuses an email already on it; should
 * one be added by a save that skipped the lock, the table's primary key
 * refuses it too, and that says the same, on the email field.
 */
const addBetaTester: AdminService["addBetaTester"] = async (actor, input) => {
  try {
    return await onDatabase(BETA_TESTERS, "write", () => sampleArm.addBetaTester(actor, input));
  } catch (error) {
    if (postgresErrorCode(error) !== UNIQUE_VIOLATION) throw error;
    return {
      ok: false,
      error: { kind: "invalid", fieldErrors: { email: [ALREADY_A_BETA_TESTER] } },
    };
  }
};

/**
 * A new Exam. The seam's own check refuses a code that's already an Exam's;
 * should one be added by a save that skipped the lock, the exams table's
 * primary key refuses it too, and that says the same, on the code field.
 */
const createExam: AdminService["createExam"] = async (actor, input) => {
  try {
    return await stampedWrite(sampleArm.createExam, WITH_CONTENT)(actor, input);
  } catch (error) {
    if (postgresErrorCode(error) !== UNIQUE_VIOLATION) throw error;
    const code = newExamCodeOf(input);
    return { ok: false, error: { kind: "invalid", fieldErrors: { code: [alreadyAnExam(code)] } } };
  }
};

/**
 * A delete the seam's check allowed, which a foreign key still refuses: a
 * Product's, or a deck's, quiz's or Reviewer PDF's on a Topic, added by a
 * save that skipped the lock. Nothing changes, and the refusal says so.
 */
function refusedByForeignKey<Args extends unknown[], Value>(
  call: Call<Args, AdminResult<Value>>,
  reason: (...args: Args) => string,
): Call<Args, AdminResult<Value>> {
  return async (...args) => {
    try {
      // The content too: a Topic's cards, questions or Reviewer PDF are what block it.
      return await stampedWrite(call, WITH_CONTENT)(...args);
    } catch (error) {
      if (postgresErrorCode(error) !== FOREIGN_KEY_VIOLATION) throw error;
      return { ok: false, error: { kind: "invalid", fieldErrors: {}, formError: reason(...args) } };
    }
  };
}

/** What a Topic name the unique index refused says: one a save that skipped the lock took first. */
const TOPIC_NAME_TAKEN = "ANOTHER TOPIC IN THIS SUBJECT NOW HAS THIS NAME · RELOAD THE PAGE";

/**
 * A Topic's name, unique within its Subject. The seam's own check refuses a
 * name already taken; should one be taken by a save that skipped the lock,
 * the topics table's unique index refuses it too, on the name field.
 */
function refusedTakenName<Args extends unknown[], Value>(
  call: Call<Args, AdminResult<Value>>,
  message: (...args: Args) => string,
): Call<Args, AdminResult<Value>> {
  return async (...args) => {
    try {
      return await stampedWrite(call, WITH_CONTENT)(...args);
    } catch (error) {
      if (postgresErrorCode(error) !== UNIQUE_VIOLATION) throw error;
      return { ok: false, error: { kind: "invalid", fieldErrors: { name: [message(...args)] } } };
    }
  };
}

export const databaseArm: AdminService = {
  // Sign-in, and Staff and Invites.
  resolveSignIn: write(STAFF, sampleArm.resolveSignIn),
  recordDeniedSignIn: write([], sampleArm.recordDeniedSignIn),
  getLatestDeniedSignIn,
  getStaffByEmail: read(STAFF, sampleArm.getStaffByEmail),
  recordSignIn: write(STAFF, sampleArm.recordSignIn),
  listStaff: read(STAFF, sampleArm.listStaff),
  inviteStaff,
  renewInvite: write(STAFF, sampleArm.renewInvite),
  cancelInvite: write(STAFF, sampleArm.cancelInvite),
  changeStaffRole: write(STAFF, sampleArm.changeStaffRole),
  removeStaff: write(STAFF, sampleArm.removeStaff),

  listBetaTesters: read(BETA_TESTERS, sampleArm.listBetaTesters),
  addBetaTester,
  removeBetaTester: write(BETA_TESTERS, sampleArm.removeBetaTester),
  // The Members and their records, read and written by their own module (ticket 16).
  listUsers: users.listUsers,
  getMemberForAdmin: users.getMemberForAdmin,
  forceSignOut: users.forceSignOut,
  // A Member's Access Passes, granted, extended and ended by their own module (ticket 17).
  grantAccess: passes.grantAccess,
  extendAccess: passes.extendAccess,
  endAccess: passes.endAccess,
  giveCourse: courseGifts.giveCourse,
  removeCourse: courseGifts.removeCourse,
  // The Members' Privacy Requests, read and carried out by their own module (tickets 18 and 19).
  listPrivacyRequests: privacy.listPrivacyRequests,
  getPrivacyRequestForAdmin: privacy.getPrivacyRequestForAdmin,
  exportMemberData: privacy.exportMemberData,
  deleteMemberAccount: privacy.deleteMemberAccount,
  markPrivacyRequestDone: privacy.markPrivacyRequestDone,
  // The Plans for sale, read and written by their own module (Phase 4, ticket 01).
  listPlansForAdmin: plans.listPlansForAdmin,
  createPlan: plans.createPlan,
  updatePlan: plans.updatePlan,
  setPlanOnSale: plans.setPlanOnSale,
  deletePlan: plans.deletePlan,
  // The Orders admin has its own reads and writes (admin.orders.db.ts).
  listOrdersForAdmin: orders.listOrdersForAdmin,
  getOrderForAdmin: orders.getOrderForAdmin,
  saveOrderNote: orders.saveOrderNote,
  checkOrderWithPayMongo: orders.checkOrderWithPayMongo,
  markInvoiceSent: orders.markInvoiceSent,
  exportOrdersCsv: orders.exportOrdersCsv,

  // Staff Activity reads its own table, by keyset (admin.staff-activity.db.ts; ticket 15).
  listStaffActivity: staffActivity.listStaffActivity,
  // The Staff Guard's refused sign-ins, read by keyset (admin.refused-sign-ins.db.ts; UAT A-05).
  listRefusedSignIns: refusedSignIns.listRefusedSignIns,
  // The Course builder (Phase 5, ticket 01), read and saved by its own module.
  listCoursesForAdmin: courseBuilder.listCoursesForAdmin,
  getCourseForAdmin: courseBuilder.getCourseForAdmin,
  createCourse: courseBuilder.createCourse,
  updateCourse: courseBuilder.updateCourse,
  setCourseVisibility: courseBuilder.setCourseVisibility,
  setCourseAccess: courseBuilder.setCourseAccess,
  listOneTimePurchases: courseBuilder.listOneTimePurchases,
  setCoursePrice: courseBuilder.setCoursePrice,
  setCourseOnSale: courseBuilder.setCourseOnSale,
  deleteCourse: courseBuilder.deleteCourse,
  createCourseModule: courseBuilder.createCourseModule,
  renameCourseModule: courseBuilder.renameCourseModule,
  moveCourseModule: courseBuilder.moveCourseModule,
  deleteCourseModule: courseBuilder.deleteCourseModule,
  createLesson: courseBuilder.createLesson,
  updateLesson: courseBuilder.updateLesson,
  moveLesson: courseBuilder.moveLesson,
  moveLessonToModule: courseBuilder.moveLessonToModule,
  setLessonPublished: courseBuilder.setLessonPublished,
  deleteLesson: courseBuilder.deleteLesson,
  startLessonUpload: courseBuilder.startLessonUpload,
  finishLessonUpload: courseBuilder.finishLessonUpload,
  checkLessonVideo: courseBuilder.checkLessonVideo,
  previewLessonVideo: courseBuilder.previewLessonVideo,

  // The catalogue part runs the sample arm's code over the catalogue it loads;
  // an Owner's sales read their own records (admin.sales.db.ts; ticket 11).
  getOverview: async (actor) => {
    const [catalogue, owners] = await Promise.all([
      read(CATALOGUE, sampleArm.getOverviewCatalogue)(actor),
      sales.salesOverview(actor),
    ]);
    return { ...catalogue, sales: owners };
  },
  getPaidToday: sales.getPaidToday,

  getSettingsForAdmin: read(CATALOGUE, sampleArm.getSettingsForAdmin),
  updateWebsiteSettings: stampedWrite(sampleArm.updateWebsiteSettings),

  listProductsForAdmin: read(CATALOGUE, sampleArm.listProductsForAdmin),
  setProductFlags: stampedWrite(sampleArm.setProductFlags),
  listExamsForAdmin: read(CATALOGUE, sampleArm.listExamsForAdmin),
  getProductForAdmin: read(CATALOGUE, sampleArm.getProductForAdmin),
  createProduct: stampedWrite(sampleArm.createProduct),
  updateProduct: stampedWrite(sampleArm.updateProduct),
  previewProductDelete: read(CATALOGUE, sampleArm.previewProductDelete),
  deleteProduct: stampedWrite(sampleArm.deleteProduct),

  listReviewsForAdmin: read(CATALOGUE, sampleArm.listReviewsForAdmin),
  getReviewForAdmin: read(CATALOGUE, sampleArm.getReviewForAdmin),
  createReview: stampedWrite(sampleArm.createReview),
  updateReview: stampedWrite(sampleArm.updateReview),
  setReviewPinned: stampedWrite(sampleArm.setReviewPinned),
  moveReviewPin: stampedWrite(sampleArm.moveReviewPin),
  previewReviewDelete: read(CATALOGUE, sampleArm.previewReviewDelete),
  deleteReview: stampedWrite(sampleArm.deleteReview),

  listFaqsForAdmin: read(CATALOGUE, sampleArm.listFaqsForAdmin),
  getFaqForAdmin: read(CATALOGUE, sampleArm.getFaqForAdmin),
  createFaq: stampedWrite(sampleArm.createFaq),
  updateFaq: stampedWrite(sampleArm.updateFaq),
  moveFaq: stampedWrite(sampleArm.moveFaq),
  deleteFaq: stampedWrite(sampleArm.deleteFaq),

  // Each returns the Exam page, which shows the Topic content that blocks a delete.
  getExamPageForAdmin: read(WITH_CONTENT, sampleArm.getExamPageForAdmin),
  updateExamHeader: stampedWrite(sampleArm.updateExamHeader, WITH_CONTENT),
  updateSubjectNames: stampedWrite(sampleArm.updateSubjectNames, WITH_CONTENT),
  setExamSection: stampedWrite(sampleArm.setExamSection, WITH_CONTENT),
  updateBundleOffer: stampedWrite(sampleArm.updateBundleOffer, WITH_CONTENT),
  updateExamSeo: stampedWrite(sampleArm.updateExamSeo, WITH_CONTENT),
  updateOfficialExamDate: stampedWrite(sampleArm.updateOfficialExamDate, WITH_CONTENT),
  createExam,
  addSubject: stampedWrite(sampleArm.addSubject, WITH_CONTENT),
  deleteSubject: refusedByForeignKey(
    sampleArm.deleteSubject,
    (_actor, _code, subject) =>
      `A Product, a Course or Member App content now uses ${typedCode(subject)}. Reload the page to see it.`,
  ),
  deleteExam: refusedByForeignKey(
    sampleArm.deleteExam,
    (_actor, code) =>
      `A Product, a Course or Member App content now belongs to ${typedCode(code)}. Reload the page to see it.`,
  ),

  listTopicsForAdmin: read(WITH_CONTENT, sampleArm.listTopicsForAdmin),
  createTopic: refusedTakenName(sampleArm.createTopic, (_actor, input) => {
    const form = newTopicFormSchema.safeParse(input);
    return form.success ? alreadyATopic(form.data.name, form.data.subject) : TOPIC_NAME_TAKEN;
  }),
  renameTopic: refusedTakenName(sampleArm.renameTopic, () => TOPIC_NAME_TAKEN),
  moveTopic: stampedWrite(sampleArm.moveTopic, WITH_CONTENT),
  deleteTopic: refusedByForeignKey(
    sampleArm.deleteTopic,
    () => "This Topic now has content, so it can’t be deleted. Reload the page to see it.",
  ),
  // One Subject's cards or quizzes, read and saved by the import itself.
  planCardImport,
  confirmCardImport,
  planQuizImport,
  confirmQuizImport,
  // One Topic's deck and cards, read and saved by the card editor itself.
  getDeckForAdmin: deckEditor.getDeckForAdmin,
  getCardImageForAdmin: deckEditor.getCardImageForAdmin,
  createCard: deckEditor.createCard,
  updateCard: deckEditor.updateCard,
  moveCard: deckEditor.moveCard,
  deleteCard: deckEditor.deleteCard,
  setDeckVisibility: deckEditor.setDeckVisibility,
  setDeckFreePreview: deckEditor.setDeckFreePreview,
  // One Topic's quiz and questions, read and saved by the quiz screen itself.
  getQuizForAdmin: quizEditor.getQuizForAdmin,
  getQuestionFigureForAdmin: quizEditor.getQuestionFigureForAdmin,
  updateQuizSettings: quizEditor.updateQuizSettings,
  setQuizVisibility: quizEditor.setQuizVisibility,
  setQuizFreePreview: quizEditor.setQuizFreePreview,
  // One question at a time, saved by the question editor itself (ticket 10).
  createQuestion: quizEditor.createQuestion,
  updateQuestion: quizEditor.updateQuestion,
  moveQuestion: quizEditor.moveQuestion,
  deleteQuestion: quizEditor.deleteQuestion,
  // The Reviewer PDFs and their job (ticket 12), read and written by their own module.
  listReviewerPdfsForAdmin: reviewerPdfs.listReviewerPdfsForAdmin,
  recordReviewerPdf: reviewerPdfs.recordReviewerPdf,
  deleteReviewerPdf: reviewerPdfs.deleteReviewerPdf,
  runReviewerPdfJob: reviewerPdfs.runReviewerPdfJob,
  restartStaleReviewerPdfJobs: reviewerPdfs.restartStaleReviewerPdfJobs,
  getReviewerPdfForAdmin: reviewerPdfs.getReviewerPdfForAdmin,
  getReviewerPdfPageForAdmin: reviewerPdfs.getReviewerPdfPageForAdmin,
  placeReviewerPdf: reviewerPdfs.placeReviewerPdf,
  setReviewerPdfPublished: reviewerPdfs.setReviewerPdfPublished,
  setReviewerPdfFreePreview: reviewerPdfs.setReviewerPdfFreePreview,

  getSitePageForAdmin: read(CATALOGUE, sampleArm.getSitePageForAdmin),
  updateSitePageSeo: stampedWrite(sampleArm.updateSitePageSeo),
  getAboutForAdmin: read(CATALOGUE, sampleArm.getAboutForAdmin),
  updateAboutSection: stampedWrite(sampleArm.updateAboutSection),

  getPromoForAdmin: read(CATALOGUE, sampleArm.getPromoForAdmin),
  updatePromoBanner: stampedWrite(sampleArm.updatePromoBanner),
  setPromoBannerVisible: stampedWrite(sampleArm.setPromoBannerVisible),
  getAnnouncementForAdmin: read(CATALOGUE, sampleArm.getAnnouncementForAdmin),
  updateAnnouncement: stampedWrite(sampleArm.updateAnnouncement),
};
