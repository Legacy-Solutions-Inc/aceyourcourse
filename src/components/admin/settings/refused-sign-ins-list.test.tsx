import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { DeniedSignIn, RefusedSignInList as List } from "@/services/admin.types";

import { RefusedSignInsList } from "./refused-sign-ins-list";

// The Refused sign-ins tab for Owners (UAT A-05): each refused Admin sign-in,
// newest first, with its email, the reason in words and the time in Manila;
// "Older" and "Newest" by the cursor; an empty state. Read-only.

function refusal(n: number, fields: Partial<DeniedSignIn> = {}): DeniedSignIn {
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    email: `user${n}@example.com`,
    reason: "not-staff",
    // 17:30 on 25 Nov in UTC is 1:30 am on 26 Nov in Manila.
    at: "2026-11-25T17:30:00.000Z",
    ...fields,
  };
}

/** Pure: the text of each cell in a table row. */
const cellsOf = (row: HTMLElement | undefined) =>
  row
    ? within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent)
    : [];

const listOf = (entries: DeniedSignIn[], olderBefore: number | null = null): List => ({
  entries,
  olderBefore,
});

describe("RefusedSignInsList", () => {
  it("shows each refusal's email, reason in words and Manila time, in the order given", () => {
    render(
      <RefusedSignInsList
        list={listOf([
          refusal(2, {
            email: "expired.invite@example.com",
            reason: "invite-expired",
            at: "2026-12-09T02:05:00.000Z",
          }),
          refusal(1, { email: "juan.delacruz@gmail.com" }),
        ])}
        query={{ before: null }}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "REFUSED SIGN-INS" })).toBeVisible();
    const table = screen.getByRole("table", { name: "Refused sign-ins" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Email", "Reason", "When (Manila)"]);
    const [, newest, older] = within(table).getAllByRole("row");
    expect(cellsOf(newest)).toEqual([
      "expired.invite@example.com",
      "Invite expired",
      "9 DEC 2026, 10:05 AM",
    ]);
    expect(cellsOf(older)).toEqual([
      "juan.delacruz@gmail.com",
      "Not Staff",
      "26 NOV 2026, 1:30 AM",
    ]);
    expect(within(table).getByText("9 DEC 2026, 10:05 AM")).toHaveAttribute(
      "dateTime",
      "2026-12-09T02:05:00.000Z",
    );
  });

  it("links to the older page by the cursor, and none past the last", () => {
    const { rerender } = render(
      <RefusedSignInsList list={listOf([refusal(51)], 2)} query={{ before: null }} />,
    );
    expect(screen.getByRole("link", { name: "Older" })).toHaveAttribute(
      "href",
      "/admin/settings/activity?tab=refused&before=2",
    );
    expect(screen.queryByRole("link", { name: "Newest" })).toBeNull();

    rerender(<RefusedSignInsList list={listOf([refusal(1)])} query={{ before: 2 }} />);
    expect(screen.queryByRole("link", { name: "Older" })).toBeNull();
    expect(screen.getByRole("link", { name: "Newest" })).toHaveAttribute(
      "href",
      "/admin/settings/activity?tab=refused",
    );
  });

  it("says when there are none yet", () => {
    render(<RefusedSignInsList list={listOf([])} query={{ before: null }} />);
    expect(screen.getByText("No refused sign-ins yet.")).toBeVisible();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("offers no action on a refusal: no button, and no link but Settings and the pages", () => {
    render(<RefusedSignInsList list={listOf([refusal(2), refusal(1)], 1)} query={{ before: 5 }} />);
    expect(screen.queryAllByRole("button")).toEqual([]);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "← Settings",
      "Newest",
      "Older",
    ]);
  });
});
