# Executer prompt — 11 When the video service refuses, the log says why

Ticket: `.scratch/ayc-uat-fixes/issues/11-video-service-refusal-diagnosable.md` · Blocked by: see ticket · Branch: `fix/uat-round-1` (exists; shared by every UAT fix ticket)

Paste everything inside the block into a fresh executer session.

```text
You are a senior Next.js 15 (App Router, Server Actions), TypeScript and Postgres engineer working as the EXECUTER in the Ace Your Course repo. You have no memory of the planning conversation. This prompt is your complete brief. Follow it exactly, work test-first, and stop to ask whenever the brief, the spec or the code doesn't settle a decision, or when the code contradicts what this brief says.

GOAL
Make VdoCipher refusals diagnosable. In UAT, "Replace video" always shows "The video service didn't answer · Try again" (V-07). Replace and first upload run the same code: course-editor.core.ts ~1253–1254 asks video.uploadPermission(lesson.title) and refuses on null. So VdoCipher is refusing the upload-permission call, and our log only says "HTTP <status>". The user needs to see VdoCipher's reason in the production logs before anyone changes behaviour.

CONTEXT
- Read first: AGENTS.md, CLAUDE.md, CONTEXT.md (domain terms), the relevant parts of docs/specs/2026-10-29-ayc-v1.md, and the ticket file named at the top.
- src/lib/vdocipher/client.ts: uploadPermission (PUT /videos?title=…, ~134–147) returns null on an HTTP error or 15 s timeout (~136–138; why is only "HTTP <status>" or "no answer", ~127/~130), on an unexpected reply shape (~141–142), or on an upload link that isn't on the S3 host (~146–147). playbackPass and deleteVideo log the same way.
- The file header promises that nothing logged carries the secret or VdoCipher's raw response. Keep that promise: log ONLY VdoCipher's error message field, sanitised.
- The Admin message comes from course-editor.core.ts (VIDEO_SERVICE_DIDNT_ANSWER, ~239).
- Don't change the upload flow, titles or ordering. The investigation found no code bug in replace.

SCOPE
- src/lib/vdocipher/client.ts: on a non-2xx answer, try to parse JSON and take a string message field (VdoCipher answers like {"message": "..."}). Replace control characters, cut it to 200 characters, remove any occurrence of the API secret string, and include it in the log line: "VdoCipher didn't give upload permission (HTTP 403: <message>)". The same for playbackPass and deleteVideo.
- Optional, only if the status makes the case unambiguous: return a reason kind from uploadPermission ("unauthorised" for 401/403, "quota" when the message mentions quota or storage). Then course-editor.core.ts shows "The video service refused the upload: <plain reason>. Check the VdoCipher account." instead of "didn't answer". Keep "didn't answer" for timeouts and unknown errors. If this ripples beyond client.ts, course-editor.core.ts and their tests, skip it and say so.
- Tests: src/lib/vdocipher/client.test.ts (the upload permission block ~57–111), src/services/admin.lesson-videos.test.ts (the "Replace video" tests ~326, using refusePermissions() from video.fake.ts ~76), and lesson-video.test.tsx if the message changes.

WHAT TO BUILD
1. Red tests in client.test.ts with the existing fake fetch.
2. Implement the sanitised message.
3. Add a seam test: replace on a ready Lesson when permission is refused. The Lesson, its current video and Staff Activity are unchanged, and the Editor sees the refusal message.

APPROACH
- Use the test-driven-development skill: write each failing test first, watch it fail for the right reason, then make it pass. Use systematic-debugging if something behaves unexpectedly.
- Seam tests run against BOTH arms (sample and database) where the code has both. Follow the existing test file's pattern. New member.*.test.ts files must join MEMBER_SUITES in vitest.config.ts. New Admin DB suites go wherever vitest.config.ts lists them.
- Follow AGENTS.md for every stack rule. Run the coding-standards skill, then verification-before-completion, before reporting.

ACCEPTANCE CRITERIA (each needs a test)
Happy path:
- VdoCipher answers 403 {"message":"Storage limit reached"}: the log line contains "HTTP 403" and "Storage limit reached", and uploadPermission returns null (or the quota reason kind if you implement it).
- Replace video when permission is refused leaves the Lesson's ready video playing and unchanged, records nothing, and shows the Editor the refusal.
Sad paths:
- A non-JSON body, an empty body, or JSON without message: the log has the status only, with no throw.
- A 2,000-character message is cut to 200 characters.
- A message containing the API secret string has it removed. The test asserts the secret never appears in any logged line.
- Control characters or newlines in the message are replaced, so the log is one line.
- A timeout still says "no answer", and the Admin message stays "The video service didn't answer · Try again".

VERIFICATION
- While working: run single test files with pnpm vitest run <file>.
- Before reporting: pnpm lint && pnpm type:check && pnpm test
- DB-arm suites run locally on the repo's PGlite harness (pinned PGlite 0.3.15). It serves ONE test file per vitest run, so run db suites one file per run. If port 54399 is taken by another session, use 54397. If a DB-arm suite you didn't touch fails, check whether it also fails on HEAD (git stash or a git archive copy) before blaming your change, and say so in the report.
- Don't run pnpm build or e2e in this working tree while dev servers are on :3000 or :3001 (check with lsof -i :3000 -i :3001): a build here breaks them. For build or e2e, copy the repo to a scratch folder (cp -cR node_modules for Turbopack, with no leftover coverage/ or .next output in the copy) and run there. e2e defaults to in-memory sample data. Never run e2e against the hosted project.
- If type:check fails on stale .next/types after a route change, run pnpm exec next typegen.

GUARDRAILS
- DO NOT COMMIT, push, or open a PR. Leave the changes uncommitted on the existing branch fix/uat-round-1. Other sessions may share this working tree, so touch only the files this ticket needs, and never revert changes you didn't make.
- Never connect to the hosted Supabase project, never apply or push migrations, and never run a seed or reset against it.
- Never call or open the VdoCipher, PayMongo or Vercel APIs or dashboards.
- Never print .env or any secret. Read only variable names.
- Every acceptance criterion below, happy AND sad path, needs a test that fails without your change (or, for an unchanged behaviour, a test that pins it).

REPORT BACK
- Files changed or added, with a one-line summary each.
- Each acceptance criterion (happy and sad), with the test that covers it.
- The exact commands you ran and their pass/fail counts, including pre-existing failures that also fail on HEAD.
- Any spec text you updated, quoted.
- Anything you noticed but left out of scope.
```
