import type { Metadata } from "next";

import { AdminScreen } from "@/components/admin/admin-screen";
import { ActivityTabs } from "@/components/admin/settings/activity-tabs";
import { RefusedSignInsList } from "@/components/admin/settings/refused-sign-ins-list";
import { StaffActivityList } from "@/components/admin/settings/staff-activity-list";
import { requireOwner } from "@/lib/admin/guard";
import {
  parseActivityTab,
  parseRefusedSignInParams,
  refusedSignInsHref,
} from "@/lib/admin/refused-sign-ins-view";
import { activityHref, parseActivityParams } from "@/lib/admin/staff-activity-view";
import { listRefusedSignIns, listStaffActivity } from "@/services/admin";

type SearchParams = Record<string, string | string[] | undefined>;

interface StaffActivityPageProps {
  searchParams: Promise<SearchParams>;
}

/** The tab's own title: Staff Activity, or Refused sign-ins. */
export async function generateMetadata({
  searchParams,
}: StaffActivityPageProps): Promise<Metadata> {
  const tab = parseActivityTab(await searchParams);
  return { title: tab === "refused" ? "Refused sign-ins" : "Staff Activity" };
}

/**
 * Staff Activity, under Settings, for Owners only (Phase 4, ticket 15; spec,
 * Phase 4 → Orders Admin): the records the filters and cursor in the URL
 * match, read fresh on every request. Beside it, ?tab=refused lists the
 * Admin sign-ins the Staff Guard refused (UAT A-05; spec story 53); any
 * other tab value shows Staff Activity. An Editor is sent to the 403 screen,
 * and the seam refuses them too. Read-only: the screen has no actions.
 */
export default async function StaffActivityPage({ searchParams }: StaffActivityPageProps) {
  const params = await searchParams;
  const tab = parseActivityTab(params);
  // Each tab checks the Owner (and reads) before anything is shown.
  const list = tab === "refused" ? await refusedSignIns(params) : await staffActivity(params);

  return (
    <AdminScreen screen="settings">
      <div className="flex min-w-0 flex-col gap-4">
        <ActivityTabs tab={tab} />
        {list}
      </div>
    </AdminScreen>
  );
}

async function staffActivity(params: SearchParams) {
  const query = parseActivityParams(params);
  const actor = await requireOwner(activityHref(query));
  const listed = await listStaffActivity(actor, query);
  // requireOwner just let an Owner in, so the list can't refuse them.
  if (!listed.ok) throw new Error(`Staff Activity refused an Owner: ${listed.error.kind}`);
  return <StaffActivityList list={listed.value} />;
}

async function refusedSignIns(params: SearchParams) {
  const query = parseRefusedSignInParams(params);
  const actor = await requireOwner(refusedSignInsHref(query));
  const listed = await listRefusedSignIns(actor, query);
  // requireOwner just let an Owner in, so the list can't refuse them.
  if (!listed.ok) throw new Error(`Refused sign-ins refused an Owner: ${listed.error.kind}`);
  return <RefusedSignInsList list={listed.value} query={query} />;
}
