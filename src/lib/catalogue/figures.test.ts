import { describe, expect, it } from "vitest";

import { countOf, formatCount, formatRating, plural } from "./figures";

describe("formatRating", () => {
  it.each([
    [4.8, "4.8"],
    [5, "5.0"],
    [4.25, "4.3"],
  ])("shows %j to one decimal place as %j", (rating, label) => {
    expect(formatRating(rating)).toBe(label);
  });
});

describe("formatCount", () => {
  it("groups thousands the Philippine way", () => {
    expect(formatCount(764)).toBe("764");
    expect(formatCount(1234567)).toBe("1,234,567");
  });
});

describe("plural", () => {
  it.each([
    [0, "ratings"],
    [1, "rating"],
    [2, "ratings"],
  ])("words a count of %d as %j", (count, word) => {
    expect(plural(count, "rating")).toBe(word);
  });

  it("takes the plural that isn't the word with an s", () => {
    expect(plural(1, "quiz", "quizzes")).toBe("quiz");
    expect(plural(0, "quiz", "quizzes")).toBe("quizzes");
  });
});

describe("countOf", () => {
  it.each([
    [0, "0 ratings"],
    [1, "1 rating"],
    [2, "2 ratings"],
    [1234, "1,234 ratings"],
  ])("gives %d with its word: %j", (count, label) => {
    expect(countOf(count, "rating")).toBe(label);
  });

  it("takes the plural that isn't the word with an s", () => {
    expect(countOf(3, "quiz", "quizzes")).toBe("3 quizzes");
  });
});
