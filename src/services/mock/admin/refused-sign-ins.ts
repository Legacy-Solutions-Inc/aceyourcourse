import { getSampleStore } from "@/services/mock/sample-store";
import { refusedSignInCalls, type RefusedSignInStore } from "@/services/refused-sign-ins.core";

// The sample arm of the Refused sign-ins list (UAT A-05): the shared call
// (src/services/refused-sign-ins.core.ts) over the in-memory sample store.
// The store's refused sign-ins are only ever appended to, so a record's seq
// is its place in them, from 1, as the database's identity column numbers them.

const sampleRefusedSignInStore: RefusedSignInStore = {
  async listRefusedSignIns({ beforeSeq, limit }) {
    return structuredClone(
      getSampleStore()
        .deniedSignIns.map((attempt, index) => ({ ...attempt, seq: index + 1 }))
        .filter(({ seq }) => beforeSeq === null || seq < beforeSeq)
        .reverse()
        .slice(0, limit),
    );
  },
};

export const { listRefusedSignIns } = refusedSignInCalls(sampleRefusedSignInStore);
