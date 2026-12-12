// Shopee figures as the Website shows them, e.g. "4.8" and "1,234", and the one
// helper for a count and its word, e.g. "1 rating" and "2 ratings".

const countFormat = new Intl.NumberFormat("en-PH");

/** A star rating to one decimal place: 5 → "5.0". */
export function formatRating(rating: number): string {
  return rating.toFixed(1);
}

/** A count of ratings or units sold, grouped the Philippine way: 1234 → "1,234". */
export function formatCount(count: number): string {
  return countFormat.format(count);
}

/** The word for a count: plural(1, "rating") → "rating", plural(0, "quiz", "quizzes") → "quizzes". */
export function plural(count: number, one: string, many = `${one}s`): string {
  return count === 1 ? one : many;
}

/** A count with its word: 0 → "0 ratings", 1 → "1 rating", 1234 → "1,234 ratings". */
export function countOf(count: number, one: string, many?: string): string {
  return `${formatCount(count)} ${plural(count, one, many)}`;
}
