import { z } from "zod";

import { CURSOR } from "@/lib/admin/staff-activity-view";
import { paths } from "@/paths";
import type { DeniedReason, RefusedSignInQuery } from "@/services/admin.types";

// ─────────────────────────────────────────────────────────────────────────────
// The Staff Activity screen's two tabs and the Refused sign-ins list in the
// URL (UAT A-05): /admin/settings/activity shows Staff Activity, as it always
// has; ?tab=refused shows the refused sign-ins, with &before=<seq> for an
// older page. Anything else in the address falls back to Staff Activity, or
// to the first page. Pure.
// ─────────────────────────────────────────────────────────────────────────────

type SearchParams = Record<string, string | string[] | undefined>;

/** The screen's tabs. */
export type ActivityTab = "activity" | "refused";

/** The only tab the URL names; anything else, or nothing, is Staff Activity. */
const refusedTabSchema = z.literal("refused");

/** A cursor is a record's `seq`, as Staff Activity's is. */
const cursorSchema = z.string().trim().regex(CURSOR).transform(Number);

const first = (raw: string | string[] | undefined) => (Array.isArray(raw) ? raw[0] : raw);

/** Pure: which tab the URL opens; anything but tab=refused opens Staff Activity. */
export function parseActivityTab(params: SearchParams): ActivityTab {
  return refusedTabSchema.safeParse(first(params.tab)).success ? "refused" : "activity";
}

/** Pure: the Refused sign-ins list's cursor from the URL; one that isn't a `seq` reads as the first page. */
export function parseRefusedSignInParams(params: SearchParams): RefusedSignInQuery {
  const before = cursorSchema.safeParse(first(params.before));
  return { before: before.success ? before.data : null };
}

/** Pure: the Refused sign-ins list's URL for a page. */
export function refusedSignInsHref({ before }: RefusedSignInQuery): string {
  return before === null
    ? paths.admin.refusedSignIns
    : `${paths.admin.refusedSignIns}&before=${before}`;
}

const REASONS: Record<DeniedReason, string> = {
  "not-staff": "Not Staff",
  "invite-expired": "Invite expired",
};

/** Pure: why a sign-in was refused, in words. */
export function refusedReasonLabel(reason: DeniedReason): string {
  return REASONS[reason];
}
