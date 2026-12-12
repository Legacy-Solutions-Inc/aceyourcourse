import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ActivityTabs } from "./activity-tabs";

// The Staff Activity screen's two tabs (UAT A-05): links, the current one
// marked as the page.

describe("ActivityTabs", () => {
  it.each([
    ["activity", "STAFF ACTIVITY"],
    ["refused", "REFUSED SIGN-INS"],
  ] as const)("marks the %s tab as the page", (tab, current) => {
    render(<ActivityTabs tab={tab} />);
    const nav = screen.getByRole("navigation", { name: "Activity" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["STAFF ACTIVITY", "/admin/settings/activity"],
      ["REFUSED SIGN-INS", "/admin/settings/activity?tab=refused"],
    ]);
    expect(within(nav).getByRole("link", { current: "page" })).toHaveTextContent(current);
  });
});
