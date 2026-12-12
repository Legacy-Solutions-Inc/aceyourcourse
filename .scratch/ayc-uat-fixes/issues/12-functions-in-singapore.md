# 12 — Run the server functions in Singapore

**From UAT:** slowness behind V-01/V-02 and M-08, and the earlier Admin slowness. Responses still come from both `sin1` and `iad1` (US East).

**What to build:** Set `"regions": ["sin1"]` in vercel.json so every function runs next to the Supabase project (confirm the Supabase region is Southeast Asia (Singapore) first).

**Blocked by:** The user confirming the Supabase project's region (Supabase → Project Settings → General).

**Status:** waiting-for-user

- [ ] vercel.json has regions ["sin1"], and the crons are unchanged
- [ ] Sad path: vercel.json is still valid JSON and the existing tests that read it pass
