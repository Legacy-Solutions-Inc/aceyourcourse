# Executer prompt — 08 Update Next.js

Ticket: `.scratch/ayc-video/issues/08-update-nextjs.md` · Blocked by: 05 · Branch: `feat/phase5-video` (shared by every Phase 5 ticket; no new branch)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js and TypeScript engineer who upgrades production frameworks safely, working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, and stop to ask whenever the brief, the release notes or the code doesn't settle a decision.

GOAL
Move the Platform from Next.js 15.5.20 to the latest 15.5 patch release, so that it no longer carries the critical and high-severity flaws the security review found. Nobody using the site should notice any change: every page, sign-in, payment and video flow works exactly as before, and every existing protection still holds. This is follow-up 1 of docs/security-review.md, and it must land before Phase 4 and 5 merge into main.

CONTEXT
- Read first:
  - docs/security-review.md: "9. Dependencies" (the `next` and `sharp` rows) and "Follow-ups → 1. Update Next.js: high"
  - AGENTS.md, CLAUDE.md (but this prompt's no-commit rule overrides it)
  - .scratch/ayc-video/issues/08-update-nextjs.md (the ticket and its checkboxes)
- What the review found in `next` 15.5.20 (`pnpm audit --prod`):
  - critical: remote code execution through the image optimiser (SVG, AVIF)
  - critical: remote code execution on Windows servers (doesn't apply on Vercel, but goes with the upgrade)
  - high: a denial of service through Server Actions
  - high: two server-side request forgeries
  - high: the `sharp` 0.34.5 bundled inside Next.js (the app's own `sharp` is 0.35.5 and stays as it is)
- The target: the newest 15.5.x release. On 2026-11-29 that is 15.5.29 (npm dist-tag `backport`). Check `pnpm view next dist-tags` and `pnpm view next versions` and use the newest 15.5.x if there's a later one. Never Next.js 16.
- Where Next.js is set up:
  - package.json: `next` and `eslint-config-next` (both `^15.5.7` today, resolving to 15.5.20); `react` and `react-dom` ^19.1.0; `pnpm` 10.6.5 (packageManager)
  - next.config.ts: `images.remotePatterns` from `storageImagePatterns(NEXT_PUBLIC_SUPABASE_URL)` (src/lib/catalogue-bucket.ts), plus the server-only packages setting used by src/services/page-images.sharp.ts. No `dangerouslyAllowSVG`, and no raised Server Action body limit. Keep it that way.
  - src/middleware.ts and src/lib/csp.ts: security headers and the CSP nonce (tests: src/middleware.test.ts, e2e/website-shell.spec.ts)
  - Scripts: `dev` (next dev --turbopack), `build`, `start`, `lint` (next lint), `type:check`, `test`, `test:coverage`, `test:e2e`, `test:db`, `check:bundle` (tsx scripts/check-client-bundle.ts, reads .next)
- Existing protections the upgrade must not break, with their tests:
  - Security headers and CSP nonce on every page: src/middleware.test.ts, e2e/website-shell.spec.ts
  - Signed-out visitors to /admin and /app are sent to sign-in: the Admin and Member App e2e sign-in specs
  - Image optimiser only for the Storage bucket: src/lib/catalogue-bucket.test.ts
  - Development routes refuse in production: src/app/api/dev/uploads/[id]/route.test.ts, src/app/api/dev/card-images/[token]/route.test.ts
  - PayMongo webhook with a bad signature changes nothing: src/app/api/paymongo/webhook/route.test.ts, src/lib/paymongo/webhook.test.ts
  - No server-only name in the client bundle: `pnpm check:bundle` against a build

SCOPE
Modify:
- package.json: only the `next` and `eslint-config-next` specifiers, both set to `^<target>` (for example `^15.5.29`), the same version for both
- pnpm-lock.yaml: whatever those two upgrades bring with them, and nothing else on purpose
- docs/security-review.md: mark follow-up 1 done, and update the `next` and `sharp` rows of "9. Dependencies", "Results at a glance" and the follow-up count in the Summary
- application code only if the upgrade breaks something, and only a small, obvious fix. A change of more than a few lines, or one that changes behaviour, means stop and ask.
Don't touch: any other dependency, react or react-dom, pnpm overrides or resolutions, next.config.ts's image and Server Action settings, docs/specs/, docs/adr/, docs/mockup/, CONTEXT.md, .env, the temporary password sign-in.

APPROACH
1. Pre-flight.
   - Run `git status`. Allowed uncommitted changes: .scratch/ only. Stop and report anything else.
   - Run `git branch --show-current`. It must be feat/phase5-video; if not, `git switch feat/phase5-video`. Do NOT create a branch. If main has commits this branch lacks (`git log --oneline HEAD..main`), stop and ask.
   - Confirm that ticket 05 is present: docs/security-review.md exists and lists follow-up 1. If it's missing, stop and ask.
   - Run `lsof -nP -iTCP:3000 -iTCP:3001 -sTCP:LISTEN`. If anything is listening, STOP and ask the user to stop their dev servers. `pnpm install` replaces node_modules underneath them. Never stop or kill them yourself.
   - Check `ps` for another executer's processes or a running Vitest. If you find one, stop and ask.
2. Record the starting point (save the outputs in your scratchpad, not in the repo):
   - `pnpm list next eslint-config-next` (expect 15.5.20)
   - `pnpm audit --prod`, plus a short count of critical, high, moderate and low findings
   - `pnpm test`: the list of failing tests, if any. This is your baseline for "fails on HEAD too".
3. Read the release notes for every release from 15.5.21 to the target (https://github.com/vercel/next.js/releases) and the security advisories they fix. Note anything that asks for a config or code change. If one needs more than a small, obvious change, stop and ask.
4. Skills: nextjs-app-router, testing-unit, testing-e2e, systematic-debugging (if anything breaks), coding-standards, verification-before-completion, requesting-code-review.
5. Upgrade:
   - `pnpm add next@<target>` and `pnpm add -D eslint-config-next@<target>`. Never `pnpm update` without names, and never `pnpm up --latest`.
   - Check that package.json shows `^<target>` for both, and that `git diff --stat` touches only package.json and pnpm-lock.yaml.
   - `pnpm why next`: exactly one Next.js version. `pnpm why sharp`: note which `sharp` Next.js now pulls in.
6. Run `pnpm lint && pnpm type:check && pnpm test`. If type:check fails on stale .next/types, run `pnpm exec next typegen` and try again. Fix only what the upgrade broke, the smallest fix that works. A new failure that isn't in your baseline is yours to explain.
7. Build and run e2e in the scratchpad copy (see VERIFICATION), then run the recorded sad-path checks against that copy.
8. Run `pnpm audit --prod` again and compare it with step 2. If any critical or high finding inside `next` (or its bundled `sharp`) is still listed at the target version, stop and report it with its reachability. Don't add an override.
9. Update docs/security-review.md. Use the review's plain style and put no secrets in it:
   - follow-up 1: "Done on <date>: next and eslint-config-next <target>", plus the audit counts before and after
   - the `next` and `sharp` rows of "9. Dependencies", "Results at a glance", and the Summary's follow-up list and count
   - leave the other follow-ups as they are
10. Verify, run requesting-code-review on your diff, fix the in-scope findings, then report.

ACCEPTANCE CRITERIA
Happy paths:
- package.json has `next` and `eslint-config-next` at `^<target>` (the newest 15.5.x), and `pnpm why next` shows a single version.
- Apart from what those two upgrades bring with them, no dependency changed in pnpm-lock.yaml (show `git diff --stat` and the top-level changes).
- Lint, type check, unit tests, coverage (thresholds unchanged), the scratchpad build, `pnpm check:bundle` and e2e all pass. The only failures allowed also fail on HEAD (see the repo gotchas).
- `pnpm audit --prod` no longer lists the review's Next.js findings (image optimiser RCE, Windows RCE, Server Action denial of service, the two request forgeries) or the bundled `sharp` 0.34.5 issues. Anything still listed is explained in the report.
- docs/security-review.md marks follow-up 1 done, with the date, the version and the audit counts before and after.
Sad paths (each needs a passing test or a recorded, repeatable check against the scratchpad production server):
- Every page still sends the Content-Security-Policy header with a nonce (src/middleware.test.ts, e2e/website-shell.spec.ts, and `curl -sI http://localhost:<port>/` on the scratchpad server).
- A signed-out request to /admin and to /app is still redirected to sign-in (the e2e sign-in specs, and `curl -s -o /dev/null -w "%{http_code} %{redirect_url}"` for each).
- The image optimiser still refuses a host other than the Storage bucket (src/lib/catalogue-bucket.test.ts, and `/_next/image?url=https%3A%2F%2Fexample.com%2Fx.png&w=640&q=75` returns 400 on the scratchpad server).
- Development routes still refuse in production mode (the two /api/dev route tests, and a request to /api/dev/uploads/x on the scratchpad `next start` server returns 404).
- A PayMongo webhook with a bad signature still changes nothing (src/app/api/paymongo/webhook/route.test.ts).
- No server-only variable name appears in the client bundle (`pnpm check:bundle` against the scratchpad build).
- If the target needs a large or behaviour-changing code change, or the audit still lists a critical or high finding inside Next.js, you stopped and asked instead of working around it.

VERIFICATION
Run, and show the last lines of each:
- `pnpm lint && pnpm type:check && pnpm test`
- `pnpm test:coverage` (the thresholds must still pass; don't lower them)
- `pnpm build`, in the scratchpad copy, with DATABASE_URL, the NEXT_PUBLIC_SUPABASE_* variables, SUPABASE_SECRET_KEY, both PAYMONGO_* variables and VDOCIPHER_API_SECRET blanked; then `pnpm check:bundle` in that copy
- `pnpm start` in the scratchpad copy on a free port (never 3000 or 3001) for the recorded curl checks above; stop it afterwards
- `pnpm test:e2e`, in the scratchpad copy (the in-memory sample data). If the admin project is skipped because a website spec failed, rerun with `--project=admin --no-deps` and report both.
- `pnpm test:db`: show that the database suites skip locally. They run in CI.
- `pnpm audit --prod`, before and after
Follow verification-before-completion.
Repo gotchas:
- The user's dev servers on :3000 and :3001 run LIVE against the hosted project. Never run Playwright or any probe against them, never kill them, and never run `pnpm build` in the working tree. Run the build, `pnpm start` and e2e in a scratchpad copy on a free port. To make the copy, rsync the tree without node_modules, .next, .git, coverage, test-results and playwright-report, then `cp -cR` node_modules back in. Do this after the upgrade, so the copy has the new packages. Make sure the copy has no leftover coverage/ or build output.
- `pnpm add` needs the npm registry. Reading the Next.js release notes on GitHub is fine. Nothing else external.
- `next lint` may print a deprecation notice in 15.5. Leave it; moving to the ESLint CLI is a follow-up, not this ticket.
- Check `ps` for parallel Vitest runs before a full run.
- Don't add throwaway probe specs to e2e/. Recorded curl checks go in your report, not the repo.
- Known failures on HEAD (check they're in your step 2 baseline or fail on HEAD too, and report rather than fix): the sharp beforeAll timeouts (page-images.sharp, reviewer-reader), products-list.spec:173, the e2e overview promo-banner spec, and the database-arm member.payments / member.billing suites on PGlite. To check an e2e failure against HEAD, make a second scratchpad copy from `git archive HEAD` and install it with `pnpm install --frozen-lockfile --offline` (the old versions are in the pnpm store).

GUARDRAILS
- Do NOT run git commit, git push, git stash, git reset --hard or git rebase, and don't open a PR. Leave every change uncommitted on feat/phase5-video, and do NOT create a branch. This overrides the commit rules in CLAUDE.md, AGENTS.md and .claude/commands/handoff.md.
- Change only `next` and `eslint-config-next`. Never move to Next.js 16. Add no override or resolution, and don't touch react, react-dom or any other package. If something else seems to need upgrading, stop and ask.
- Never connect to the hosted Supabase project, PayMongo, VdoCipher or Vercel, and never test against a deployed site.
- Never touch the other project's Supabase on ports 54321–54324. No Docker.
- Don't edit docs/mockup/, docs/specs/, docs/adr/ or CONTEXT.md.
- Never print .env, keys or connection strings, never read .env beyond variable names, and never put a real person's email address in the repo or the report.
- Don't weaken next.config.ts. No `dangerouslyAllowSVG`, no wider `remotePatterns`, no larger Server Action body limit, no `unoptimized` workaround.
- Don't remove or weaken the temporary password sign-in.

REPORT BACK
Reply with:
1. the branch and `git status --short`
2. the versions before and after (`pnpm list next eslint-config-next`, `pnpm why next`, and the `sharp` Next.js now pulls in), and `git diff --stat`
3. each acceptance criterion (this prompt's and the ticket's checkboxes) marked ✅ or ❌, with the test or recorded check that proves it; mark the CI-only ones "CI only, not run here"
4. the results of each verification command, including the curl checks and `pnpm audit --prod` before and after
5. any code change the upgrade needed, with the reason and the release note behind it, or "None"
6. anything left over (findings still in the audit, deprecation notices, follow-ups), highest risk first
7. "No migration"
8. the line "Nothing committed or pushed."
```
