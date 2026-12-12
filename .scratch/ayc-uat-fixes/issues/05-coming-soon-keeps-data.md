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
