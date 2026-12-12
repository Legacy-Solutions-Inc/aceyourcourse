import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { testLiveProduct, testReview } from "../../../test/fixtures/catalogue";
import { ProductReviews } from "./product-reviews";

describe("ProductReviews", () => {
  it("shows the Shopee rating with its date, then every Review", () => {
    render(
      <ProductReviews
        product={testLiveProduct()}
        reviews={[testReview(), testReview({ id: "rev-test-2", text: "Second review." })]}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Reviews" })).toBeInTheDocument();
    expect(screen.getByTestId("review-summary")).toHaveTextContent(
      "★ 4.8 · 197 ratings on Shopee · as of Oct 2026",
    );
    expect(screen.getAllByRole("figure")).toHaveLength(2);
  });

  it.each([
    [0, "★ 4.8 · 0 ratings on Shopee · as of Oct 2026"],
    [1, "★ 4.8 · 1 rating on Shopee · as of Oct 2026"],
  ])("words a count of %d on Shopee", (ratingCount, summary) => {
    const shopee = { rating: 4.8, ratingCount, unitsSold: 3, asOf: "2026-10-29" };
    render(<ProductReviews product={testLiveProduct({ shopee })} reviews={[testReview()]} />);
    expect(screen.getByTestId("review-summary")).toHaveTextContent(summary);
  });

  it("says there are no written Reviews yet when there are none", () => {
    render(<ProductReviews product={testLiveProduct()} reviews={[]} />);
    expect(screen.getByText("No written reviews yet")).toBeInTheDocument();
    expect(screen.getByText(/buyers have left star ratings but no comments/i)).toBeInTheDocument();
    expect(screen.queryByText(/^No reviews yet\./)).not.toBeInTheDocument();
    expect(
      screen.getByText(/bought it\? leave a review on the store you ordered from/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole("figure")).not.toBeInTheDocument();
  });

  it.each([
    ["no Shopee figures", null],
    ["a count of 0", { rating: 0, ratingCount: 0, unitsSold: 0, asOf: "2026-10-29" }],
  ])("never says buyers have left ratings with %s", (_, shopee) => {
    render(<ProductReviews product={testLiveProduct({ shopee })} reviews={[]} />);
    expect(
      screen.getByText("No reviews yet. Bought it? Leave one on the store you ordered from."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/buyers have left star ratings/i)).not.toBeInTheDocument();
    expect(screen.queryByText("No written reviews yet")).not.toBeInTheDocument();
  });

  it("leaves the rating out for a Product with no Shopee figures", () => {
    render(<ProductReviews product={testLiveProduct({ shopee: null })} reviews={[]} />);
    expect(screen.queryByTestId("review-summary")).not.toBeInTheDocument();
  });
});
