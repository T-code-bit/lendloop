# LendLoop — neighbourhood tool-lending board

**Borrow what you need. Lend what you don't.**
Take-home build by Brian Olela. AI assistance disclosure: an LLM assistant was used to help write code and documentation for this take-home; architecture, security decisions and final review are the applicant's responsibility, and he can walk through every part in interview.

## Stack
Next.js (App Router) · Clerk auth · Convex data/backend · n8n automation · TypeScript.

## What it does
- Public page: read-only available tools (**name + category only, no owner details**), "Sign in to lend or borrow" (Clerk).
- Signed-in: list tools (name/category/condition/description), request a date range, approve/decline incoming, mark returned; category filter; **My listings / My requests / Incoming requests**; automation activity on requests.
- Roles: `user` (own listings/requests only) and `admin` (remove any listing, view all loans, mark Trusted Lender). **Enforced inside Convex functions** (`convex/lendloop.ts`) via Clerk identity → `users` table, never only in the UI. Overlap checks prevent double-booking approved loans.
- Live: https://lendloopnexus.vercel.app · https://lendloop.tribaltechnexus.co.ke — Clerk auth (sign-up/sign-in) + Convex backend wired end to end; public board reads Convex, signed-in users list/request/approve against Convex with roles enforced server-side. Without keys the UI falls back to a local demo board.

## n8n automation (`n8n/`)
1. `01-request-notification.json` — Convex action POSTs a data-minimised payload (event + request id only, no names/emails) to an n8n webhook, **HMAC-SHA256 signed** (`x-lendloop-signature`); workflow verifies, then mock-notifies (swap node for email/Slack). Convex retries 3× with backoff and records an idempotency key first, so retries don't duplicate.
2. `02-overdue-reminders.json` — daily schedule → signed POST to Convex HTTP `/overdue` → per-loan reminder (mock) → signed, **idempotent** write-back to `/reminder-sent` (same key = no duplicate reminder record).
3. `03-error-handler.json` — error workflow so failures are visible, never silent. Set it as the error workflow on 1 & 2 after import.

Secrets live only in env vars / n8n credentials — never in code or exported JSON (workflows reference `$env.*` names only).

## Local setup
```bash
npm install
cp .env.example .env.local   # Clerk keys + NEXT_PUBLIC_CONVEX_URL
npx convex dev               # creates deployment + convex/_generated, set CLERK_JWT_ISSUER_DOMAIN, N8N_WEBHOOK_URL, N8N_SHARED_SECRET in Convex dashboard
# Clerk: create a JWT template named "convex"
docker compose up -d         # n8n on :5678 — import n8n/*.json, set N8N_SHARED_SECRET + CONVEX_SITE_URL
npm run dev
npm test && npm run build
```
To make an admin: set that user's `role` to `admin` in the Convex `users` table (no self-service escalation path exists by design).

## Security & data minimisation
Least privilege server-side; public query projects only name/category; webhook payloads carry ids, not personal data; HMAC both directions with constant-time compare on the Convex HTTP side; input length validation; no secrets in repo; audit trail in `automationEvents`. In a healthcare context the same pattern applies: role-scoped record access enforced server-side, audit logging on sensitive reads, encryption in transit/at rest, and minimum-necessary fields to every integration.

## Production changes I'd make
Real email/Slack nodes + bounce handling; Clerk webhook user sync instead of lazy provisioning; rate limiting + abuse reports; image uploads via signed URLs; pagination/indexes at scale; observability (Sentry/Datadog) and alerting on the error workflow; E2E tests with seeded Clerk/Convex test users; backups/retention policy; accessibility pass.
