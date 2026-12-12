# 10 — Small display fixes

**From UAT:** W-09, A-18, W-26, M-07, A-34.

**What to build:**

1. **Announcement bar flash (W-09):** a dismissed bar must not flash on reload. Use a nonce'd inline script before hydration, reading the existing localStorage key, plus a CSS gate. **No cookie:** the Privacy Policy says the Website sets no cookies.
2. **"1 ratings" (A-18):** add one shared plural helper. Use it for every ratings and count label on the Website, and replace the copied local `plural` functions.
3. **"Buyers have left star ratings" with none (W-26):** on Product and Exam pages with no ratings, show a no-ratings line instead.
4. **"Sign in" wraps at about 900px (M-07):** stop the header's Member App links from wrapping, and check 760–1024px.
5. **Pinned counter (A-34):** keep "N of 9 pinned on Home", which counts only pins Home actually shows. Add "+N pinned on hidden Products" when there are any, and a "NOT ON HOME" hint on those rows, so the counter and the switches add up.

**Blocked by:** None.

**Status:** ready-for-agent

- [ ] Each part has a test; sad paths: localStorage unavailable (the bar shows and nothing throws); 0 and 1 for every count; a Product with ratings but no written Reviews; a pin on a hidden or Coming Soon Product
