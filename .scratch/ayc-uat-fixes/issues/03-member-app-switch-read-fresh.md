# 03 — The Member App switch is read fresh, never from the cache

**From UAT:** A-04 (the "Not authorised" screen offers "Go to the website"). Also explains the first M-07 report (Member App buttons missing after the redeploy).

**What to build:** `getWebsiteSettings()` adds `memberAppLive: memberAppLive()` _inside_ the `unstable_cache`d catalogue read, and so does `listFaqs` (FAQ group titles). The cached value is only refreshed when Settings is saved. So turning `MEMBER_APP_LIVE` on, then redeploying, can leave the old value in place: the Website hides its Member App buttons and the 403 screen says "Go to the website". The switch must be read from the environment on every request, outside the cache.

**Blocked by:** None.

**Status:** ready-for-agent

- [ ] `getWebsiteSettings()` returns the cached settings plus `memberAppLive` read fresh on each call
- [ ] FAQ group titles and the "requires Member App" FAQ filter use the fresh value too
- [ ] Nothing else that reads `memberAppLive` goes through a cache
- [ ] Sad path, tested: the cache is warm with the switch off, the env flips to on, and the next call reports on (and the reverse), with no Settings save
- [ ] The 403 screen shows "Go to the member app" when the switch is on, and "Go to the website" when it is off
