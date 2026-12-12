# Executer prompt — 01 Lesson video watermark readable on light and dark slides

Ticket: `.scratch/ayc-uat-fixes/issues/01-video-watermark-visible.md` · Blocked by: none · Branch: `fix/uat-round-1` off `main` (shared by both UAT fix tickets)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js and TypeScript engineer working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, work test-first, and stop to ask if the brief and the code disagree.

GOAL
A Lesson video's drifting watermark (the Member's email and short Member ID; the Staff email in the Admin Lesson preview) must be readable on white lecture slides as well as on dark footage. Today a UAT tester watched 25 seconds of a lesson made of white slides and saw no watermark at all.

CONTEXT
- Cause: src/lib/vdocipher/client.ts, playbackPass().
  - It asks VdoCipher for a 5-minute OTP whose `annotate` is a JSON string holding ONE item: {type:"rtext", text, alpha:"0.60", color:"0xFFFFFF", size:"15", interval:"5000"}.
  - White text at 60% opacity disappears on white slides.
- Decided fix (planner's call, don't reopen it): send TWO rtext items with the same text and the same alpha, size and interval. One is dark (color "0x000000"), the other light (color "0xFFFFFF"), each at alpha "0.50", size "15", interval "5000". They drift independently, so at least one is readable on any background. Keep VdoCipher's string formats exactly as the existing code does: alpha, size and interval are strings, and the color is a "0x" hex string.
- VdoCipher annotation docs, as already cited in the file header: https://www.vdocipher.com/docs/server/playbackauth/anno. Don't call VdoCipher. Tests use the existing fake fetch in src/lib/vdocipher/client.test.ts.
- Both callers share playbackPass, so one change covers both:
  - Member Lesson page: src/app/app/(shell)/courses/[course]/lessons/[lesson]/page.tsx
  - Admin preview: src/app/admin/(shell)/content/courses/actions.ts
  Don't change either caller unless a test proves you must.
- Read first: AGENTS.md, CLAUDE.md, CONTEXT.md (Lesson, Course, watermark terms), docs/adr/ (the VdoCipher ADR, 0013).

SCOPE (exact files)
- src/lib/vdocipher/client.ts: build the annotate array from a small named constant or helper, so the two items aren't copy-pasted literals. Update the header comment that says "annotate draws the watermark text".
- src/lib/vdocipher/client.test.ts: update the existing annotate expectation, and add the new cases below.
- Nothing else. No UI change, no sample-player change, no env change, no migration.

APPROACH
1. Use the test-driven-development skill. First change the existing playbackPass test so it expects the two-item annotate. Watch it fail, then make it pass.
2. Keep the existing behaviour and its tests: video id validation, the TTL, the Authorization header, the null-plus-log on failure, and never logging the secret or VdoCipher's raw response.
3. Run verification-before-completion before you report.

ACCEPTANCE CRITERIA (each one needs a test)
Happy path:
- playbackPass(validId, "a@b.com · AYC-1234") POSTs /videos/{id}/otp with ttl 300. JSON.parse(body.annotate) equals exactly two items, in this order: the dark item {type:"rtext", text:<watermark>, alpha:"0.50", color:"0x000000", size:"15", interval:"5000"}, then the light item with color "0xFFFFFF" and the same other fields.
- It still returns {kind:"vdocipher", otp, playbackInfo} parsed from VdoCipher's answer.
Sad paths:
- An invalid video id (for example "../x" or "") returns null and makes NO fetch call.
- VdoCipher answers non-2xx, or times out: the result is null, a log line is written, and that log line doesn't contain the API secret.
- VdoCipher answers 200 with the wrong shape: null, plus a log line.
- Watermark text with a double quote, a backslash, "<", "&" and a non-ASCII character (for example `Ñ"\<&`): body.annotate is still valid JSON, and both items' text round-trips unchanged.

VERIFICATION
- Single test file while you work: pnpm vitest run src/lib/vdocipher/client.test.ts
- Before reporting: pnpm lint && pnpm type:check && pnpm test
- Don't run pnpm build or e2e in this working tree while dev servers are on :3000 or :3001 (check with lsof -i :3000 -i :3001): a build here breaks them. If you want a build, copy the repo to a scratch folder (cp -cR node_modules for Turbopack) and build there. No e2e is needed for this ticket.

GUARDRAILS
- DO NOT COMMIT, push, or open a PR. Leave the changes uncommitted on branch fix/uat-round-1 (create it from main if it doesn't exist; another session may share this tree, so don't touch files outside SCOPE).
- Never connect to the hosted Supabase project, never apply migrations, and never call VdoCipher, PayMongo or Vercel, nor open their dashboards.
- Never print .env or any secret. Read only variable names.
- Don't change the watermark's text (memberWatermark) or what it contains.

REPORT BACK
- Files changed, with a one-line summary each.
- Each acceptance criterion, with the test that covers it.
- The exact commands you ran and their pass/fail counts.
- Anything you noticed but left out of scope.
```
