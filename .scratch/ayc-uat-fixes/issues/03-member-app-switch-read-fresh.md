# 03 — The Member App switch is read fresh, never from the cache

**From UAT:** A-04 (the "Not authorised" screen offers "Go to the website"). Also explains the first M-07 report (Member App buttons missing after the redeploy).

**What to build:** `getWebsiteSettings()` adds `memberAppLive: memberAppLive()` _inside_ the `unstable_cache`d catalogue read, and so does `listFaqs` (FAQ group titles). The cached value is only refreshed when Settings is saved. So turning `MEMBER_APP_LIVE` on, then redeploying, can leave the old value in place: the Website hides its Member App buttons and the 403 screen says "Go to the website". The switch must be read from the environment on every request, outside the cache.

**Blocked by:** None.

**Status:** done

- [ ] `getWebsiteSettings()` returns the cached settings plus `memberAppLive` read fresh on each call
- [ ] FAQ group titles and the "requires Member App" FAQ filter use the fresh value too
- [ ] Nothing else that reads `memberAppLive` goes through a cache
- [ ] Sad path, tested: the cache is warm with the switch off, the env flips to on, and the next call reports on (and the reverse), with no Settings save
- [ ] The 403 screen shows "Go to the member app" when the switch is on, and "Go to the website" when it is off

## Comments

**Run if-ayc-uat-fixes-20261212035651** — lean mode

The Member App switch is now kept out of the cache. In src/services/catalogue.ts, the seam caches two new arm reads: `listFaqPageItems` (every FAQ shown on the FAQ page, with quotes credited, before the app filter) and `getStoredWebsiteSettings` (the settings without `memberAppLive`). They are cached under new key names with the same tags as before. The exported `listFaqs()` and `getWebsiteSettings()` still return the same shapes, but now apply `memberAppLive()` on every call, through the new pure helpers `faqGroups(items, appLive)` and `withMemberAppSwitch(settings)` in catalogue.rules.ts. Both arms (catalogue.mock.ts and catalogue.db.ts) export the new reads. Every other place that reads the switch (users page, member-app guard, admin promo mock) already called `memberAppLive()` directly, outside any cache. Tests: new sample-arm tests in catalogue.cache.test.ts, a DB-arm test in catalogue.cache.db.test.ts, two more 403 screen tests in denied/page.test.tsx, an updated stand-in arm in catalogue.selector.test.ts, and a `cachedValues()` helper in test/fake-next-cache.ts. lint, type:check, prettier, test:coverage (455 files passed, 18 skipped; 8586 tests passed) and build are all green.

**Acceptance criteria**

- ✅ proven — getWebsiteSettings() returns the cached settings plus memberAppLive read fresh on each call: src/services/catalogue.cache.test.ts: 'reports the switch on once it's turned on, with the settings still cached' and 'reports the switch off once it's turned off, with the settings still cached'. contactEmail stays the cached seed value while memberAppLive follows the env. Both were red before the change. The contract tests in test/catalogue-contract.ts still pass for unset/'false'/'true'.
- ✅ proven — FAQ group titles and the 'requires Member App' FAQ filter use the fresh value too: src/services/catalogue.cache.test.ts 'lists the Member App FAQs once the switch is on, and hides them once it's off'. The FAQs are emptied in the store, which proves the cache is serving them. The 'buying' group then becomes 'Buying and the app' with where-to-buy, digital, auto-renew, two-devices, discounts, installments, and goes back to 'Buying' with where-to-buy, discounts, installments. It was red before the change.
- ✅ proven — Nothing else that reads memberAppLive goes through a cache: grep across src: the only unstable_cache use is src/services/catalogue.ts, and there is no 'use cache'. The other readers (admin users page, src/lib/member-app/guard.ts, src/services/mock/admin/promo.ts) call memberAppLive() directly. catalogue.cache.test.ts 'keeps the switch out of what it caches' checks that the cached values for both reads have no memberAppLive field. It was red before the change.
- ✅ proven — Sad path: cache warm with switch off, env flips on, next call reports on (and the reverse), no Settings save: src/services/catalogue.cache.test.ts covers both directions on the sample arm with no revalidateTag. src/services/catalogue.cache.db.test.ts 'reads the Member App switch afresh after a redeploy, though the settings stay cached' covers the database arm, but it has not been run here: it runs in CI only (no Docker or PGlite harness in the repo).
- ✅ proven — The 403 screen shows 'Go to the member app' when the switch is on, and 'Go to the website' when it is off: src/app/admin/denied/page.test.tsx: 'offers the member app instead once the Member App switch is on', the existing off test, the new 'offers the website while MEMBER_APP_LIVE is unset', and the new 'follows the switch after it's turned on and off, though the settings stay cached' (with a warm fake data cache; red against the old cached getWebsiteSettings).

**Decisions I made**

- A changed switch is modelled in tests as a redeploy: vi.stubEnv plus vi.resetModules, with the fake Next data cache and the sample store (on globalThis) carried over. This matches production, where serverEnv is parsed once at import and only a new deployment changes MEMBER_APP_LIVE while Vercel's Data Cache lives on. I kept the house rule that the env is validated at import (serverEnv) rather than reading process.env on every call.
- The cached reads use new key names (listFaqPageItems, getStoredWebsiteSettings) and their tags are unchanged. A side effect: old Data Cache entries that hold a frozen memberAppLive are never served after deploy.
- Moved the FAQ grouping and app filter into an exported pure `faqGroups(shown, appLive)`, and the settings merge into `withMemberAppSwitch(settings)`, both in catalogue.rules.ts. The arms keep `listFaqs` and `getWebsiteSettings`, built on top of these, so the shared contract tests still run on each arm unchanged.
- Added `listFaqPageItems` and `getStoredWebsiteSettings` to the CatalogueService interface, so both arms are type-checked against them.
- Added a `cachedValues()` helper to test/fake-next-cache.ts so a test can check that the cached data has no memberAppLive field.
- Updated the stand-in database arm in catalogue.selector.test.ts: listFaqs and getWebsiteSettings now reach the arm through the two cached reads, so the stand-in returns marker data through those.

**Review**: core

**Gates**: lint ✅, type-check ✅, test-coverage ✅, build ✅
