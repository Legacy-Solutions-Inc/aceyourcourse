# 05 — Coming Soon hides a Product's price and figures but keeps them

**From UAT:** A-19 (saving with Coming Soon on wipes the price, variations, Listings and Shopee figures; switching it off doesn't bring them back).

**What to build:** Coming Soon becomes display-only. The Admin keeps whatever price, variations, Listings and Shopee figures were stored, and the Website keeps hiding them for Coming Soon Products (no price, left out of counts, sorting, the price filter, the ratings table, best sellers, JSON-LD and store links), as it already does by state. Switching Coming Soon off shows them again.

**Spec change:** spec line ~766 ("A Coming Soon Product has no price, variations, Listings or Shopee figures") now means _shown_, not _stored_. Update the spec line.

**Blocked by:** None.

**Status:** ready-for-agent

- [ ] Coming Soon on → save → off → save: price, variations, Listings and figures are unchanged
- [ ] A new Product created as Coming Soon with no price still saves (price stays optional while Coming Soon)
- [ ] The Website shows no price, figures or store links for a Coming Soon Product that has them stored, and leaves it out of counts, sorting, the price filter, the ratings table, best sellers and JSON-LD
- [ ] Sad path: switching Coming Soon OFF on a Product with no price is refused with the usual "price needed" error
- [ ] No migration

## Comments

**Run if-ayc-uat-fixes-20261212035651 stopped — environment problem.**

The Edit on docs/specs/2026-10-29-ayc-v1.md failed with: "implement-feature guard: blocked — docs/specs/2026-10-29-ayc-v1.md is locked by the profile (docs/specs/**)". Lines 765-766 of that file still read "A Coming Soon Product has no price, variations, Listings or Shopee figures." The ticket (issues/05-coming-soon-keeps-data.md, line 7) requires this line to be updated. The edit I tried would have replaced that bullet with: "A Coming Soon Product _shows_ no price, variations, Listings or Shopee figures. They are hidden, not stored: the data stays and comes back when Coming Soon is turned off (changed 2026-12-11, UAT A-19)." I did not run any tests or lint, because nothing changed.

Verifier: The contradiction is real and exact.

1. The ticket asks for a spec edit. Line 7 of this file says: "Spec change: spec line ~766 (...) now means _shown_, not _stored_. Update the spec line." The README in the same folder also marks 05 as "ready (spec change)".
2. The line is still unchanged. Lines 765-766 of docs/specs/2026-10-29-ayc-v1.md still read "A Coming Soon Product has no price, variations, Listings or Shopee figures." The spec does not appear in git status as modified.
3. The run's profile forbids that edit. docs/agents/implement-feature.md, line 92, sets `"lockedPaths": ["docs/mockup/**", "docs/specs/**", "docs/adr/**", "CONTEXT.md"]`. That matches the guard message the role reported.

So in this automated run, the ticket's required spec update cannot be made. The code part is a separate matter and has no such conflict. Making Coming Soon display-only, keeping the stored price, variations, Listings and figures, and refusing to turn Coming Soon off when there is no price all still look buildable. The spec-line edit has to go to the human (under "Needs you"), or the profile lock has to be lifted for this one file.
