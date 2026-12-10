import "server-only";

import { desc, lt } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { asDatabaseError } from "@/lib/db/errors";
import * as schema from "@/lib/db/schema";
import { deniedSignInFromRow } from "@/services/admin.rows";
import { refusedSignInCalls, type RefusedSignInStore } from "@/services/refused-sign-ins.core";

// ─────────────────────────────────────────────────────────────────────────────
// The Refused sign-ins list on Postgres (UAT A-05): the shared call
// (src/services/refused-sign-ins.core.ts) over the denied_sign_ins table,
// read by keyset on its identity column `seq`, newest first. seq has no
// index of its own: the table holds only refused attempts, and Owners read it
// rarely, so a scan stays cheap (add one by migration if that changes).
// Drizzle bypasses RLS, so authorisation is the seam's role check and the
// Staff Guard (coding standards §3).
// ─────────────────────────────────────────────────────────────────────────────

const { deniedSignIns } = schema;

const databaseRefusedSignInStore: RefusedSignInStore = {
  async listRefusedSignIns({ beforeSeq, limit }) {
    try {
      const rows = await getDb()
        .select()
        .from(deniedSignIns)
        .where(beforeSeq === null ? undefined : lt(deniedSignIns.seq, beforeSeq))
        .orderBy(desc(deniedSignIns.seq))
        .limit(limit);
      return rows.map((row) => ({ ...deniedSignInFromRow(row), seq: row.seq }));
    } catch (error) {
      throw asDatabaseError(error);
    }
  },
};

export const { listRefusedSignIns } = refusedSignInCalls(databaseRefusedSignInStore);
