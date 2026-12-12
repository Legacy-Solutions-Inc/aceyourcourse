# 10 — Small display fixes

**From UAT:** W-09, A-18, W-26, M-07, A-34.

**What to build:**

1. **Announcement bar flash (W-09):** a dismissed bar must not flash on reload. Use a nonce'd inline script before hydration, reading the existing localStorage key, plus a CSS gate. **No cookie:** the Privacy Policy says the Website sets no cookies.
2. **"1 ratings" (A-18):** add one shared plural helper. Use it for every ratings and count label on the Website, and replace the copied local `plural` functions.
3. **"Buyers have left star ratings" with none (W-26):** on Product and Exam pages with no ratings, show a no-ratings line instead.
4. **"Sign in" wraps at about 900px (M-07):** stop the header's Member App links from wrapping, and check 760–1024px.
5. **Pinned counter (A-34):** keep "N of 9 pinned on Home", which counts only pins Home actually shows. Add "+N pinned on hidden Products" when there are any, and a "NOT ON HOME" hint on those rows, so the counter and the switches add up.

**Blocked by:** None.

**Status:** done

- [ ] Each part has a test; sad paths: localStorage unavailable (the bar shows and nothing throws); 0 and 1 for every count; a Product with ratings but no written Reviews; a pin on a hidden or Coming Soon Product

## Comments

**Run if-ayc-uat-fixes-20261212071931** — lean mode

All five display fixes are built test-first.

1. **Announcement bar:** a nonce'd inline script (new src/components/website/announcement-gate.tsx, rendered by SiteNav just before the bar) reads the existing localStorage key. If the announcement was dismissed, it injects a style hiding that id before React runs. There is no cookie and no CSP change.
2. **Plurals:** `plural` and `countOf` in src/lib/catalogue/figures.ts now word the Website's rating and count labels and replace the seven copied helpers.
3. **No ratings:** Product and Exam pages with no ratings say "No reviews yet. Bought it? Leave one on the store you ordered from."
4. **Header:** the Member App links no longer wrap. Both buttons show from 1024px, and a single Sign in shows below that, because both buttons overflowed at 760 and 820px.
5. **Pinned counter:** the seam also returns `pinnedHidden` and a per-row `notOnHome`. The list and the Review editor show "+N PINNED ON HIDDEN PRODUCTS", and those rows say "NOT ON HOME".

**Acceptance criteria**

- ✅ proven — Part 1: a dismissed announcement bar never flashes on reload: announcement-gate.test.tsx 'hides a dismissed announcement before React runs'; site-nav.test.tsx 'runs the announcement gate, with the request's nonce, before the bar'; e2e/website-shell.spec.ts 'never shows a dismissed announcement on a reload, not even for a frame' (fails without the gate)
- ✅ proven — Sad path: with localStorage unavailable the bar shows and nothing throws: announcement-gate.test.tsx 'shows the bar, with no error, when storage is blocked'; the existing announcement-bar.test.tsx storage-blocked test still passes
- ✅ proven — A new announcement id shows again though an older one was dismissed: announcement-gate.test.tsx 'shows a new announcement though an older one was dismissed'
- ✅ proven — The CSP still has no 'unsafe-inline' for scripts: src/lib/csp.ts is unchanged and src/lib/csp.test.ts passes; announcement-gate.test.tsx 'carries the request's nonce, so the strict CSP lets it run'
- ✅ proven — Part 2: one shared plural helper words every ratings and count label, with 0 and 1 for every count: figures.test.ts (plural and countOf at 0, 1, 2 and 1,234), plus 0 and 1 cases in product-reviews.test.tsx, ratings-table.test.tsx, best-sellers.test.tsx, site-footer.test.tsx, the Home page test (hero, ticker, Reviews badge), the Product page test and the Reviews page test. About, filter chips, the FAQ and the replaced copies use the same helper under their existing tests.
- ✅ proven — Part 3: a Product or Exam page with no ratings shows a no-ratings line: product-reviews.test.tsx 'never says buyers have left ratings with %s' (no figures, and a count of 0); exam-reviews.test.tsx 'doesn't say buyers have left ratings when the Exam's Products have none'; exams/[code]/page.test.tsx, Exam with only Coming Soon Products
- ✅ proven — Sad path: a Product with ratings but no written Reviews keeps the current line: product-reviews.test.tsx 'says there are no written Reviews yet when there are none'; exams/[code]/page.test.tsx 'says buyers have left ratings when there are some but no written Reviews'
- ✅ proven — Part 4: 'Sign in' stays on one line and the header doesn't overflow from 760 to 1024px: site-nav.test.tsx 'keeps every Member App link on one line' (checks the nowrap class); e2e/website-shell.spec.ts 'keeps the header's Member App links on one line at {760, 820, 900, 960, 1023, 1024, 1280} px', run with MEMBER_APP_LIVE=true
- ✅ proven — Part 5: the pinned counter and the switches add up, with a NOT ON HOME hint on those rows: admin.reviews.test.ts 'counts only the pins Home can show' (7 on Home, 2 hidden, rows rev-001 and rev-004; sample arm only, as the database arm runs in CI); review-list.test.tsx, both tests; review-list.test.ts 'pinnedOnHomeLine with pins on hidden Products'; the Admin reviews page test; review-controls.test.tsx for the editor's counter
- ✅ proven — Sad path: a pin on a hidden or Coming Soon Product, and no extra text when there are none: Hidden: admin.reviews.test.ts 'counts only the pins Home can show'. Coming Soon: 'counts a pin on a Coming Soon Product as not on Home' (sample arm). None: review-list.test.tsx 'says nothing about hidden Products when no pin is on one'

**Decisions I made**

- The announcement gate injects a <style> keyed on the announcement's id instead of setting an attribute on <html>, so no suppressHydrationWarning is needed on <html> and a newer announcement can never be hidden by mistake. The storage key constant moved to src/lib/announcement.ts because a Server Component can't import it from a client file.
- Two helpers sit beside formatCount: plural (the word only) and countOf (grouped number plus word). courses-view.ts had the same copied plural helper though the prompt didn't list it, so it was replaced too. Inline ternaries and differently named helpers in the Admin and Member App were left alone.
- Because countOf groups thousands, the catalogue:seed and db:check command output would now print 1,000 instead of 1000.
- Other Website count labels also use the helper: the Products pill, filter chips, FAQ answer counts, Home's format count and 'N of M written reviews'.
- 'sold' needs no plural. 'followers' is text typed by Staff, such as 3.7K, not a count, so it was left as is.
- With no ratings, the Product page shows the decided line alone, without the 'No written reviews yet' title, because the two repeat each other. The Exam page uses the same string.
- Both header buttons still overflowed at 760 and 820px after nowrap and shrink-0, so the prompt's fallback was used: both buttons from lg (1024px), one Sign in below. The 760px breakpoint is unchanged, and the layout with the Member App switch off is unchanged.
- The counter text is uppercase like the rest of the Admin, and the Review editor's 'Pin on Home' hint shows the same line as the list.
- NOT ON HOME marks only pins on hidden or Coming Soon Products. A 10th or later pin on a shown Product is still covered by the existing 'HOME SHOWS THE FIRST 9' warning.
- The catalogue rules refuse a Coming Soon Product with Reviews, so that pin case is tested by changing the sample store directly, in the sample arm only.
- The header-width e2e tests skip unless MEMBER_APP_LIVE=true, because the e2e server runs with the Member App switch off by default.
- Added one sentence about the new counter to docs/specs/2026-10-29-ayc-v1.md (Phase 2, Reviews).

**Review**: core

- [nit] core/tests: The 760-1024 px header check never runs in the default e2e or CI run, and the unit test only checks a class name. (e2e/website-shell.spec.ts:113)

**Gates**: lint ✅, type-check ✅, test-coverage ✅, build ✅
