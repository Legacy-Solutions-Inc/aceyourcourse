# /implement-feature profile — aceyourcourse

> **DRAFT — not approved.** Drafted by `/implement-feature --init-profile`. Preflight refuses
> to run while the JSON block below says `"approved": false`. Review every field, then delete
> that line. Nothing here has been run.

## To check before approving

- Every gate runs locally from a fresh clone, and matches what CI runs.
- The secret paths, forbidden command patterns (production project refs, database CLIs) and
  allowed MCP tools are empty. Fill them in for this repo.
- The specialists and risky paths are a starting guess.
- `docs/agents/triage-labels.md` needs a `done` row.

## CI steps left out of the gates

- `supabase start -x realtime,imgproxy,mailpit,postgrest,postgres-meta,studio,edge-runtime,logflare,vector,supavisor`: starts services (ci.yml, database)
- `eval "$(supabase status -o env)" ⏎ secret="${SECRET_KEY:-$SERVICE_ROLE_KEY}" ⏎ echo "::add-mask::$secret" ⏎ export TEST_SUPABASE_URL="$API_URL" ⏎ export TEST_SUPABASE_SECRET_KEY="$secret" ⏎ pnpm test:db`: multi-line script in ci.yml (database): add it by hand if it is a check
- `pnpm exec playwright install --with-deps chromium`: installs browsers (ci.yml, e2e-website)
- `pnpm test:e2e --project chromium`: end-to-end test: needs a browser and running services (ci.yml, e2e-website)
- `pnpm exec playwright install --with-deps chromium`: installs browsers (ci.yml, e2e-admin)
- `pnpm test:e2e --project admin --no-deps --shard=${{ matrix.shard }}/2`: uses a CI expression (matrix, secret or context) (ci.yml, e2e-admin)
- `pnpm exec playwright install --with-deps chromium`: installs browsers (ci.yml, e2e-member-app)
- `pnpm test:e2e --project member-app --no-deps`: end-to-end test: needs a browser and running services (ci.yml, e2e-member-app)
- `supabase start -x realtime,imgproxy,mailpit,postgrest,postgres-meta,studio,edge-runtime,logflare,vector,supavisor`: starts services (ci.yml, e2e-admin-live)
- `pnpm exec playwright install --with-deps chromium`: installs browsers (ci.yml, e2e-admin-live)
- `eval "$(supabase status -o env)" ⏎ secret="${SECRET_KEY:-$SERVICE_ROLE_KEY}" ⏎ echo "::add-mask::$secret" ⏎ export PLAYWRIGHT_DATABASE_URL="$DB_URL" ⏎ export PLAYWRIGHT_SUPABASE_URL="$API_URL" ⏎ export PLAYWRIGHT_SUPABASE_PUBLISHABLE_KEY="${PUBLISHABLE_KEY:-$ANON_KEY}" ⏎ export PLAYWRIGHT_SUPABASE_SECRET_KEY="$secret" ⏎ pnpm test:e2e --project admin --no-deps --shard=${{ matrix.shard }}/3`: multi-line script in ci.yml (e2e-admin-live): add it by hand if it is a check
- `supabase start -x realtime,imgproxy,mailpit,postgrest,postgres-meta,studio,edge-runtime,logflare,vector,supavisor`: starts services (ci.yml, e2e-member-app-live)
- `pnpm exec playwright install --with-deps chromium`: installs browsers (ci.yml, e2e-member-app-live)
- `eval "$(supabase status -o env)" ⏎ secret="${SECRET_KEY:-$SERVICE_ROLE_KEY}" ⏎ echo "::add-mask::$secret" ⏎ export PLAYWRIGHT_DATABASE_URL="$DB_URL" ⏎ export PLAYWRIGHT_SUPABASE_URL="$API_URL" ⏎ export PLAYWRIGHT_SUPABASE_PUBLISHABLE_KEY="${PUBLISHABLE_KEY:-$ANON_KEY}" ⏎ export PLAYWRIGHT_SUPABASE_SECRET_KEY="$secret" ⏎ pnpm test:e2e --project member-app --no-deps --shard=${{ matrix.shard }}/2`: multi-line script in ci.yml (e2e-member-app-live): add it by hand if it is a check

## Skills

- **clean-architecture**: exists but matched no area of this repo; add it to a role by hand if it helps
- **posthog**: exists but matched no area of this repo; add it to a role by hand if it helps
- **supabase-auth**: exists but matched no area of this repo; add it to a role by hand if it helps
- **testing-e2e**: exists but matched no area of this repo; add it to a role by hand if it helps
- **playwright-expert** (user-level, not added): its name matches this repo's stack (ui). Use when writing E2E tests with Playwright, setting up test infrastructure, or debugging flaky browser tests. Invoke to write test scripts,
- **postgres-pro** (user-level, not added): its name matches this repo's stack (db). Use when optimizing PostgreSQL queries, configuring replication, or implementing advanced database features. Invoke for EXPLAIN analysis, JS
- **supabase** (user-level, not added): its name matches this repo's stack (db, ui). Use when doing ANY task involving Supabase. Triggers: Supabase products (Database, Auth, Edge Functions, Realtime, Storage, Vectors, Cron, Q
- **supabase-postgres-best-practices** (user-level, not added): its name matches this repo's stack (db). Postgres best practices maintained by Supabase, for Postgres running anywhere. Load this skill BEFORE writing or changing anything that live

## ADRs

Roles treat these as binding:

- `docs/adr/0001-shadcn-tailwind-over-mui-joy.md`
- `docs/adr/0002-supabase-only-auth.md`
- `docs/adr/0003-mock-first-service-seam.md`
- `docs/adr/0004-rsc-server-actions-first.md`
- `docs/adr/0005-multi-tenancy.md`
- `docs/adr/0006-drizzle-data-layer.md`
- `docs/adr/0007-analytics-posthog.md`
- `docs/adr/0008-single-brand-members-and-staff.md`
- `docs/adr/0009-cookieless-website-analytics.md`
- `docs/adr/0010-access-follows-the-exam.md`
- `docs/adr/0011-one-active-device-member-app-only.md`
- `docs/adr/0012-vercel-and-supabase-singapore.md`
- `docs/adr/0013-video-on-vdocipher.md`

```json
{
  "baseBranch": "main",
  "branchTemplate": "feat/{slug}",
  "installCommand": "pnpm install --frozen-lockfile",
  "gates": [
    {
      "name": "lint",
      "command": "pnpm lint",
      "kind": "check"
    },
    {
      "name": "type-check",
      "command": "pnpm type:check",
      "kind": "check"
    },
    {
      "name": "test-coverage",
      "command": "pnpm test:coverage",
      "kind": "test"
    },
    {
      "name": "build",
      "command": "pnpm build",
      "kind": "check"
    }
  ],
  "targetedTestCommand": "pnpm exec vitest run {files}",
  "commitTemplate": "feat({issue}): {title}",
  "attribution": "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>",
  "knownTrapsPath": "docs/agents/known-traps.md",
  "lockedPaths": ["docs/mockup/**", "docs/specs/**", "docs/adr/**", "CONTEXT.md"],
  "lockExisting": ["supabase/migrations/*.sql"],
  "secretPaths": ["~/.supabase/**", "~/.config/supabase/**", "~/.netrc", ".vercel/**"],
  "forbiddenCommandPatterns": [
    "https?://[a-z0-9-]+\\.supabase\\.co\\b",
    "pooler\\.supabase\\.com",
    "--db-url",
    "\\bpsql\\b",
    "\\bdrizzle-kit\\s+(push|migrate|studio|pull|drop)\\b",
    "\\bdb:(start|stop|reset|check|studio)\\b",
    "\\bcatalogue:(seed|import)\\b",
    "\\bstaff:add-owner\\b",
    "\\bsupabase\\s+(start|stop)\\b",
    ":5432[1-4]\\b",
    "\\bdocker\\b",
    "\\b(curl|wget|http|https|xh|nc)\\b[^\\n]*(vdocipher|paymongo|vercel)\\.com"
  ],
  "allowedMcpTools": [],
  "specialists": [
    {
      "name": "database",
      "paths": ["supabase/migrations/**"],
      "checklist": "A schema change is a new migration file; existing ones are never edited. Access rules (RLS or equivalent) on every new table. Test seeds mirror the real table shapes. Applying to production goes under Needs you, never run."
    },
    {
      "name": "auth",
      "paths": [
        "src/lib/auth/**",
        "src/app/auth/**",
        "src/middleware.ts",
        "src/lib/admin/guard.ts",
        "src/lib/admin/password-sign-in.ts",
        "src/lib/admin/sign-in-method.ts",
        "src/lib/member-app/device-token.ts"
      ],
      "checklist": "Supabase Auth only (ADR 0002). Every Admin read or write goes through the Staff Guard and checks the role on the server (requireOwner / roleRefusal); an Editor never receives Owner-only data, including in props sent to the browser. Production sign-in counts only the oauth amr; the password box stays behind the server-only ADMIN_PASSWORD_SIGN_IN switch. One Active Device applies to the Member App only (ADR 0011). Refused sign-ins are still recorded. Sad paths (not Staff, expired invite, wrong role) are tested."
    },
    {
      "name": "payments",
      "paths": [
        "src/lib/payments/**",
        "src/app/api/paymongo/**",
        "src/app/app/(shell)/billing/**",
        "src/services/orders*.ts",
        "src/services/admin.orders*.ts",
        "src/services/member.payment*.ts",
        "src/services/member.billing*.ts",
        "src/services/member.course-orders*.ts"
      ],
      "checklist": "Amounts are integer centavos, never floats. PayMongo webhooks verify the signature and are idempotent (a replayed event changes nothing). Order history is append-only; refunds and shortened access use the segment model in order-ledger.ts. Tests never call PayMongo. Personal data (emails, TIN) stays on the server and in Owner-only screens. A schema change is a new migration, applied by the human."
    }
  ],
  "riskyPaths": [
    "supabase/migrations/**",
    "src/app/app/(shell)/billing/[reference]/page.tsx",
    "src/app/app/(shell)/billing/actions.ts",
    "src/app/app/(shell)/billing/page.tsx",
    "src/app/auth/callback/route.ts",
    "src/components/admin/auth-screen.tsx",
    "src/components/admin/orders/invoice-request-panel.tsx",
    "src/components/admin/password-sign-in-form.tsx",
    "src/components/member-app/billing-screen.tsx",
    "src/components/member-app/billing-view.ts",
    "src/components/member-app/invoice-request-form.tsx",
    "src/components/member-app/payment-acknowledgement.tsx",
    "src/components/member-app/test-payments-strip.tsx",
    "src/lib/admin/password-sign-in.ts",
    "src/lib/auth/actions.ts",
    "src/lib/auth/session.ts",
    "src/lib/auth/strategy.ts",
    "src/lib/flashcards/study-session.ts",
    "src/lib/member-app/device-token.ts",
    "src/lib/payments/invoice-requests.ts",
    "src/lib/payments/order-ledger.ts",
    "src/lib/payments/payment-methods.ts",
    "src/lib/payments/refunds.ts",
    "src/lib/payments/sales-figures.ts",
    "src/lib/payments/tin.ts"
  ],
  "roleSkills": {
    "executor": {
      "always": ["tdd"],
      "byPath": [
        {
          "paths": ["src/**/*.tsx"],
          "skills": [
            "anime-js",
            "coding-standards",
            "data-tables",
            "forms-validation",
            "nextjs-app-router",
            "shadcn-ui",
            "tailwind-v4",
            "testing-unit"
          ]
        },
        {
          "paths": ["supabase/migrations/**"],
          "skills": ["coding-standards", "drizzle-data"]
        },
        {
          "paths": ["e2e/**"],
          "skills": ["testing-e2e"]
        },
        {
          "paths": [
            "src/lib/auth/**",
            "src/app/auth/**",
            "src/middleware.ts",
            "src/lib/admin/guard.ts"
          ],
          "skills": ["supabase-auth"]
        },
        {
          "paths": ["src/services/**/*.db.ts", "src/lib/db/**"],
          "skills": ["drizzle-data"]
        }
      ]
    },
    "reviewer": {
      "always": [],
      "byPath": [
        {
          "paths": ["src/**/*.tsx"],
          "skills": [
            "anime-js",
            "coding-standards",
            "data-tables",
            "forms-validation",
            "nextjs-app-router",
            "shadcn-ui",
            "tailwind-v4",
            "testing-unit"
          ]
        },
        {
          "paths": ["supabase/migrations/**"],
          "skills": ["coding-standards", "drizzle-data"]
        },
        {
          "paths": ["e2e/**"],
          "skills": ["testing-e2e"]
        },
        {
          "paths": [
            "src/lib/auth/**",
            "src/app/auth/**",
            "src/middleware.ts",
            "src/lib/admin/guard.ts"
          ],
          "skills": ["supabase-auth"]
        },
        {
          "paths": ["src/services/**/*.db.ts", "src/lib/db/**"],
          "skills": ["drizzle-data"]
        }
      ]
    }
  },
  "stackPackages": [
    "react",
    "react-dom",
    "next",
    "zod",
    "@supabase/supabase-js",
    "drizzle-orm",
    "tailwindcss",
    "typescript",
    "vitest"
  ],
  "stackNotes": "Tests never touch the hosted Supabase project; .env points at it, so no script that reads .env (catalogue:seed, catalogue:import, staff:add-owner, db:check, drizzle-kit push/migrate) may run. No Docker locally, so the db vitest project and live e2e run in CI only.\nKnown failures on HEAD, not caused by a ticket: the sharp beforeAll timeouts in page-images.sharp and reviewer-reader, and occasional timeouts under heavy load (rerun the file alone before blaming the change).\nA new src/services/member.*.test.ts must be added to MEMBER_SUITES in vitest.config.ts, or it runs in the wrong project.\nAdmin services use the seam in src/services/admin.ts with a sample arm (admin.mock.ts) and a database arm (admin.db.ts); new reads go in both arms and in admin.activity-coverage.test.ts, and seam tests use describe.each(ADMIN_ARMS).\n\"use server\" inline handlers must be async (only build catches it). A moved route leaves stale .next/types that fail type:check; fix with `pnpm exec next typegen`.\nCI's Postgres is 17: an FK RESTRICT violation is 23503 there (23001 on 18+). e2e defaults to in-memory sample data; specs that need the video service skip on LIVE. Never add probe specs under e2e/.\nConventional Commits, checked by commitlint (config-conventional); never --no-verify."
}
```
