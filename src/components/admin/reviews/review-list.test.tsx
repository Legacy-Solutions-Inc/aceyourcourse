import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { AdminReviewList, AdminReviewRow } from "@/services/admin.types";

import { testReview } from "../../../../test/fixtures/catalogue";
import { ReviewList } from "./review-list";

// The counter and the HOME switches add up (UAT A-34): the counter counts the
// pins Home shows, then the ones on hidden Products, whose rows say so.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/admin/reviews",
}));

const row = (id: string, homePin: number | null, notOnHome: boolean): AdminReviewRow => {
  const { product: _product, ...review } = testReview({ id, text: `Review ${id}`, homePin });
  return { review, product: { shortName: "CE Formula Flash Cards", examCode: "CE" }, notOnHome };
};

function renderList(changes: Partial<AdminReviewList>) {
  const list: AdminReviewList = {
    rows: [],
    query: { q: null, exam: null, stars: null, pinned: false },
    examCodes: ["CE"],
    total: 16,
    homeOrder: [],
    pinnedOnHome: 0,
    pinnedHidden: 0,
    products: [],
    ...changes,
  };
  render(<ReviewList list={list} selected={null} setPin={vi.fn()} move={vi.fn()} />);
}
const rowOf = (id: string) => {
  const found = screen.getAllByRole("listitem").find((li) => li.textContent?.includes(id));
  if (!found) throw new Error(`no row for ${id}`);
  return within(found);
};

describe("ReviewList", () => {
  it("counts the pins on hidden Products apart, and marks their rows NOT ON HOME", () => {
    renderList({
      rows: [row("rev-a", 1, false), row("rev-b", 2, true), row("rev-c", null, false)],
      pinnedOnHome: 7,
      pinnedHidden: 2,
    });

    expect(
      screen.getByText("7 OF 9 PINNED ON HOME · +2 PINNED ON HIDDEN PRODUCTS"),
    ).toBeInTheDocument();
    expect(rowOf("rev-b").getByText("NOT ON HOME")).toBeInTheDocument();
    expect(rowOf("rev-b").getByRole("switch")).toBeChecked();
    expect(rowOf("rev-a").queryByText("NOT ON HOME")).not.toBeInTheDocument();
    expect(rowOf("rev-c").queryByText("NOT ON HOME")).not.toBeInTheDocument();
  });

  it("says nothing about hidden Products when no pin is on one", () => {
    renderList({ rows: [row("rev-a", 1, false)], pinnedOnHome: 9 });

    expect(screen.getByText("9 OF 9 PINNED ON HOME")).toBeInTheDocument();
    expect(screen.queryByText(/HIDDEN PRODUCTS/)).not.toBeInTheDocument();
    expect(screen.queryByText("NOT ON HOME")).not.toBeInTheDocument();
  });
});
