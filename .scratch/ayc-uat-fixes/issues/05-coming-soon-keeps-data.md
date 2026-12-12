# 05 — Coming Soon hides a Product's price and figures but keeps them

**From UAT:** A-19 (saving with Coming Soon on wipes the price, variations, Listings and Shopee figures; switching it off doesn't bring them back).

**What to build:** Coming Soon becomes display-only. The Admin keeps whatever price, variations, Listings and Shopee figures were stored, and the Website keeps hiding them for Coming Soon Products (no price, left out of counts, sorting, the price filter, the ratings table, best sellers, JSON-LD and store links), as it already does by state. Switching Coming Soon off shows them again.

**Spec change:** spec line ~766 ("A Coming Soon Product has no price, variations, Listings or Shopee figures") now means _shown_, not _stored_. Update the spec line.

**Blocked by:** None.

**Status:** done

- [ ] Coming Soon on → save → off → save: price, variations, Listings and figures are unchanged
- [ ] A new Product created as Coming Soon with no price still saves (price stays optional while Coming Soon)
- [ ] The Website shows no price, figures or store links for a Coming Soon Product that has them stored, and leaves it out of counts, sorting, the price filter, the ratings table, best sellers and JSON-LD
- [ ] Sad path: switching Coming Soon OFF on a Product with no price is refused with the usual "price needed" error
- [ ] No migration

## Comments

**Run if-ayc-uat-fixes-20261212071931** — lean mode

Most of ticket 05 was already on the branch: ddd3ed0 (code), b548505 (spec line) and f98f032 (database seed test). I checked that work against every criterion and audited the readers of price, variations, Listings and Shopee figures.

I fixed one gap. With Coming Soon on, an invalid sale field blocked Save with "FIX THE FIELDS MARKED IN RED", but those fields are hidden, so nothing was marked. The form now says "TURN COMING SOON OFF TO FIX THE FIELDS IT HIDES". Turning it off shows the fields with their messages.

I also made the compare table test use a Coming Soon Product that keeps its price and figures, and corrected an outdated comment in the exam stats test. These changes are uncommitted.

**Acceptance criteria**

- ✅ proven — Coming Soon on → save → off → save: price, variations, Listings and figures are unchanged: src/services/admin.products.test.ts: 'keeps them through Coming Soon on, then off: back on sale exactly as before' and 'saves a Product with no Reviews as Coming Soon, keeping its price, variations, Listings and figures (UAT A-19)'. They pass on the sample arm. The database arm runs the same tests, but only in CI.
- ✅ proven — A new Product created as Coming Soon with no price still saves (price stays optional while Coming Soon): src/services/admin.products.test.ts: 'adds a Coming Soon Product with no price, at an address made from its name'.
- ✅ proven — The Website shows no price, figures or store links for a Coming Soon Product that has them stored, and leaves it out of counts, sorting, the price filter, the ratings table, best sellers and JSON-LD: test/catalogue-contract.ts, 'a Coming Soon Product that keeps a stored price, variations, Listing and figures (UAT A-19)', covers the Product page, the Coming Soon list, the count, sorts, price filter, best sellers and related Products. These tests cover the rest with stored sale data: price.test.ts, store-links.test.ts, json-ld.test.ts, ratings-table.test.tsx, exam-stats.test.ts, llms-txt.test.ts and compare-table.test.tsx. The sitemap entry uses no price or figures.
- ✅ proven — Sad path: switching Coming Soon OFF on a Product with no price is refused with the usual "price needed" error: src/services/admin.products.test.ts: 'refuses switching Coming Soon off on a Product with no price: ADD A PRICE, nothing saved'.
- ✅ proven — No migration: No test applies. `git diff --stat 85bdb17 -- supabase` is empty, so the branch adds no migration, and my changes don't touch supabase/.
- ✅ proven — Spec line ~766 updated to mean shown, not stored: No test applies. Commit b548505 changed docs/specs/2026-10-29-ayc-v1.md, which now says a Coming Soon Product shows none of them and keeps any it has stored (changed 2026-12-11, UAT A-19).

**Decisions I made**

- Kept the work already committed for this ticket and added only what the audit found missing.
- While Coming Soon is on, the sale fields that are filled in follow the same rules as for a Live Product, and only the price is optional. This was already committed and matches the updated spec line.
- When a hidden sale field is refused, the form message tells Staff to turn Coming Soon off, instead of the hidden sections opening by themselves. If the name is missing too, 'ADD A NAME TO SAVE' shows first.
- The editor test for turning Coming Soon off after a refusal pins existing behaviour with a stubbed answer. The test that failed first is the one at the Admin seam.

**Review**: core

- [nit] core/spec: The staged change adds a new form-level refusal message, "TURN COMING SOON OFF TO FIX THE FIELDS IT HIDES". Ticket 05 doesn't ask for it. It is a small, reasonable follow-up to keeping the sale fields: they stay validated while the editor hides them. The user should still know the ticket's acceptance criteria don't cover it. (src/services/admin.schema.ts:684)
- [nit] core/tests: The order of formErrors is a deliberate choice but untested. The diff moves the `NAME_ONLY` issue ahead of the sale-field checks so a blank name wins over HIDDEN_FIELDS. formError is the first path-[] issue (admin.schema.ts:140). No test saves a Coming Soon Product with a blank name and an invalid sale field and expects `ADD A NAME TO SAVE`. Moving the issue back would still pass every test. (src/services/admin.products.test.ts:970)

**Gates**: lint ✅, type-check ✅, test-coverage ✅ (flaky), build ✅
