# 08 — Update Next.js

**What to build:** the Platform runs on a Next.js release without the published critical and high-severity flaws that the security review found (follow-up 1 in `docs/security-review.md`). Members, Staff and visitors see no change: every page, sign-in, payment and video flow works exactly as before.

- **The upgrade:** `next` and `eslint-config-next` move from 15.5.20 to the latest 15.5 patch release (15.5.29 on 2026-11-29), both on the same version, with the lockfile updated. It stays on Next.js 15: no move to 16, no other dependency changes.
- **What it fixes:** the image optimiser's remote code execution, the Server Action denial of service, the two server-side request forgeries, and the old `sharp` bundled inside Next.js.
- **The record:** `docs/security-review.md` marks follow-up 1 done, with the date, the new version and the `pnpm audit --prod` result before and after.
- **If the patch release needs real code changes**, or the audit still lists a critical or high finding inside Next.js, the executer stops and asks rather than working around it.

**Blocked by:** 05 (the security review that found it). Do it before Phase 4 and 5 merge into `main`, and before launch.

**Status:** ready-for-agent

**Spec reference:** `docs/security-review.md`, "9. Dependencies" and "Follow-ups → 1. Update Next.js: high".

- [ ] `next` and `eslint-config-next` are both on the latest 15.5 patch release, and the lockfile resolves a single Next.js version.
- [ ] No other dependency is added, removed or upgraded on purpose.
- [ ] Lint, type check, unit tests, coverage, the build, the client bundle check and e2e all pass, apart from the known failures that also fail on HEAD.
- [ ] `pnpm audit --prod` no longer lists the Next.js critical and high findings from the security review. Anything still listed is explained in the report.
- [ ] Sad path: every page still sends the security headers (CSP with a nonce).
- [ ] Sad path: signed-out visitors to the Admin and the Member App are still sent to sign-in.
- [ ] Sad path: the image optimiser still refuses a host that isn't the Storage bucket.
- [ ] Sad path: development routes still refuse requests in production mode.
- [ ] Sad path: a PayMongo webhook with a bad signature still changes nothing.
- [ ] Sad path: no server-only variable name appears in the client bundle.
- [ ] `docs/security-review.md` follow-up 1 is marked done, with the date, the version and the audit before and after.
