// The Catalogue seam's cache tags (CONVENTIONS §3). Every read carries
// CATALOGUE_TAG and the tag of each area it reads, so an Admin save clears
// exactly the reads it affects, and clearing CATALOGUE_TAG clears them all.
//
// The spec asks for tags per Product and per Exam. They're per area instead
// (decided 2026-11-03): saving one Product clears every Product read, which
// costs nothing with a catalogue this size. Revisit in Stage B if database
// reads turn out slow.

/** On every Catalogue read. Clearing it clears the whole Catalogue. */
export const CATALOGUE_TAG = "catalogue";

/** One tag per area of the Catalogue. */
export const CATALOGUE_TAGS = {
  exams: "catalogue:exams",
  products: "catalogue:products",
  reviews: "catalogue:reviews",
  faqs: "catalogue:faqs",
  settings: "catalogue:settings",
  examPages: "catalogue:exam-pages",
  sitePages: "catalogue:site-pages",
} as const;

export type CatalogueAreaTag = (typeof CATALOGUE_TAGS)[keyof typeof CATALOGUE_TAGS];

/**
 * Cleared by every Course save (Courses & videos, and a One-time purchase's
 * price and On sale). No read is cached under it: clearing any tag makes the
 * Server Action's answer carry the fresh page, so the screen updates from
 * that answer alone, with no second request (UAT V-01, V-02).
 */
export const COURSES_TAG = "courses";
