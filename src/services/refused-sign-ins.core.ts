import { roleRefusal } from "@/services/admin.schema";
import type {
  AdminResult,
  DeniedSignIn,
  RefusedSignInList,
  RefusedSignInQuery,
  StaffActor,
} from "@/services/admin.types";
import { refused } from "@/services/content-editor.core";

// ─────────────────────────────────────────────────────────────────────────────
// The Refused sign-ins list for Owners (UAT A-05; spec story 53, "failed Admin
// sign-in attempts recorded, so that I can spot misuse"), shared by both arms
// of the Admin seam. The Staff Guard records each refusal (guard.ts); this
// only reads them.
//
// - Owners only: each record is an email, personal data, so an Editor is
//   refused and gets none of it.
// - Read-only: nothing here writes, and reading is not itself recorded.
// - Newest first, PAGE_SIZE to a page, by keyset on `seq` (never an offset),
//   as Staff Activity pages (staff-activity.core.ts): a page's cursor is its
//   last record's seq, and the next page is the records older than it, so
//   refusals recorded while an Owner pages are never repeated or skipped.
// ─────────────────────────────────────────────────────────────────────────────

/** Records to a page. */
export const REFUSED_SIGN_INS_PAGE_SIZE = 50;

const FORBIDDEN = "ONLY AN OWNER CAN SEE REFUSED SIGN-INS";

/** A recorded refusal with its place in the log: a later one always has a higher `seq`. */
export interface RefusedSignInRecord extends DeniedSignIn {
  seq: number;
}

/** How an arm reads the refused sign-ins. */
export interface RefusedSignInStore {
  /** Up to `limit` records with a seq below `beforeSeq` (or any), highest seq first. */
  listRefusedSignIns(filter: {
    beforeSeq: number | null;
    limit: number;
  }): Promise<RefusedSignInRecord[]>;
}

/** The Refused sign-ins list call, over an arm's store. */
export function refusedSignInCalls(store: RefusedSignInStore) {
  /** One page of the refused sign-ins, newest first, for an Owner. */
  async function listRefusedSignIns(
    actor: StaffActor,
    query: RefusedSignInQuery,
  ): Promise<AdminResult<RefusedSignInList>> {
    const role = roleRefusal(actor, "owner", FORBIDDEN);
    if (role) return refused(role);
    const rows = await store.listRefusedSignIns({
      beforeSeq: query.before,
      // One more than a page, to know whether an older page follows.
      limit: REFUSED_SIGN_INS_PAGE_SIZE + 1,
    });
    const page = rows.slice(0, REFUSED_SIGN_INS_PAGE_SIZE);
    const last = page.at(-1);
    return {
      ok: true,
      value: {
        entries: page.map(({ id, email, reason, at }) => ({ id, email, reason, at })),
        olderBefore: rows.length > REFUSED_SIGN_INS_PAGE_SIZE && last ? last.seq : null,
      },
      tags: [],
    };
  }

  return { listRefusedSignIns };
}
