import Link from "next/link";

import { type ActivityTab, refusedSignInsHref } from "@/lib/admin/refused-sign-ins-view";
import { cn } from "@/lib/utils";
import { paths } from "@/paths";

const TABS: { tab: ActivityTab; label: string; href: string }[] = [
  { tab: "activity", label: "STAFF ACTIVITY", href: paths.admin.staffActivity },
  { tab: "refused", label: "REFUSED SIGN-INS", href: refusedSignInsHref({ before: null }) },
];

/**
 * The Staff Activity screen's tabs, styled as the Users screen's are (UAT
 * A-05): Staff Activity (ticket 15) and the refused sign-ins beside it. Each
 * is its own address, so they're links, the current one marked as the page.
 */
export function ActivityTabs({ tab }: { tab: ActivityTab }) {
  return (
    <nav aria-label="Activity" className="flex flex-wrap border-b-[1.5px]">
      {TABS.map(({ tab: key, label, href }) => (
        <Link
          key={key}
          href={href}
          aria-current={key === tab ? "page" : undefined}
          className={cn(
            "-mr-[1.5px] border-[1.5px] border-b-0 px-4.5 py-2.5 font-mono text-[13px] font-bold tracking-[0.04em]",
            key === tab ? "bg-primary text-primary-foreground" : "bg-ayc-paper hover:bg-ayc-sand",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
