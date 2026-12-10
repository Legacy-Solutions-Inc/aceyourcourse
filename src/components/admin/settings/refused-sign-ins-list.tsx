import Link from "next/link";

import { refusedReasonLabel, refusedSignInsHref } from "@/lib/admin/refused-sign-ins-view";
import { formatLoggedAt } from "@/lib/admin/time";
import { paths } from "@/paths";
import type { RefusedSignInList, RefusedSignInQuery } from "@/services/admin.types";

const pageLink =
  "flex min-h-10 items-center border-[1.5px] bg-ayc-paper px-3.5 text-sm font-bold hover:bg-ayc-sand";
const head =
  "border-b-[1.5px] px-3.5 py-2 text-left font-mono text-[10px] font-bold tracking-[0.06em] text-ayc-slate";
const cell = "border-b border-ayc-ruled px-3.5 py-2.5 align-top";

/**
 * Refused sign-ins, for Owners (UAT A-05; spec story 53): each Admin sign-in
 * the Staff Guard refused, newest first, 50 to a page: who tried (their
 * email), why they were refused, and when, in Manila. "Older" and "Newest"
 * by the cursor in the URL. Read-only: nothing here edits or deletes a record.
 */
export function RefusedSignInsList({
  list,
  query,
}: {
  list: RefusedSignInList;
  query: RefusedSignInQuery;
}) {
  const { entries, olderBefore } = list;

  return (
    <section aria-labelledby="refused-sign-ins" className="flex max-w-250 min-w-0 flex-col gap-3">
      <Link
        href={paths.admin.settings}
        className="flex min-h-10 w-fit items-center text-sm font-semibold text-ayc-blue underline underline-offset-4"
      >
        ← Settings
      </Link>
      <h2
        id="refused-sign-ins"
        className="font-mono text-[11px] font-bold tracking-[0.06em] text-ayc-blue"
      >
        REFUSED SIGN-INS
      </h2>
      <p className="text-sm leading-normal">
        Everyone who tried to sign in to the Admin and was turned away, because they aren’t Staff or
        their Invite had expired. Times are in Manila. Nothing here can be edited or deleted.
      </p>

      {entries.length === 0 ? (
        <p className="border-[1.5px] bg-ayc-paper px-3.5 py-7 text-center text-sm text-muted-foreground">
          No refused sign-ins yet.
        </p>
      ) : (
        <div className="overflow-x-auto border-[1.5px] bg-ayc-paper">
          <table aria-label="Refused sign-ins" className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th scope="col" className={head}>
                  Email
                </th>
                <th scope="col" className={head}>
                  Reason
                </th>
                <th scope="col" className={head}>
                  When (Manila)
                </th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id} className="last:[&>td]:border-b-0">
                  <td className={`${cell} font-bold wrap-anywhere`}>{entry.email}</td>
                  <td className={cell}>{refusedReasonLabel(entry.reason)}</td>
                  <td className={`${cell} font-mono text-xs whitespace-nowrap`}>
                    <time dateTime={entry.at}>{formatLoggedAt(entry.at)}</time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {query.before !== null || olderBefore !== null ? (
        <nav aria-label="Refused sign-ins pages" className="flex flex-wrap gap-2">
          {query.before !== null ? (
            <Link href={refusedSignInsHref({ before: null })} className={pageLink}>
              Newest
            </Link>
          ) : null}
          {olderBefore !== null ? (
            <Link href={refusedSignInsHref({ before: olderBefore })} className={pageLink}>
              Older
            </Link>
          ) : null}
        </nav>
      ) : null}
    </section>
  );
}
