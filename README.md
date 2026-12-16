# Vitrina Sport

> Every move, in view.

Vitrina Sport is a bilingual sports-commerce implementation showcase built with Next.js App Router, TypeScript, Tailwind CSS, Zod, Drizzle ORM, and AWS Amplify Gen 3 managed PostgreSQL/Better Auth. It is designed to demonstrate catalog and inventory, guest/member commerce, Placetopay integrations, order tracking, accelerated delivery simulation, and an interactive explanation hub.

[Respuestas de Alejandro Agudelo Anaya y diagramas de ambos flujos (PDF)](https://vitrina.alejoanaya.dev/answer.pdf) · [Archivo del repositorio](public/answer.pdf)

## Vitrina+ sandbox

Open [the membership page](https://vitrina.alejoanaya.dev/es/membership) after registration. Hosted checkout supports a one-month purchase with optional tokenization. The Gateway preset requires explicit consent, checks instrument requirements and submits the first payment with a token. Only approval activates the plan. Membership includes the Altura jersey collection and member prices.

The server stores the encrypted token and authorized terms in a private table. The demo derives a per-account key from the sandbox secret. Changing that secret requires reauthorization or re-encryption. Turning autopay off deletes the local token and preserves the paid period. A price change pauses renewal. The delivery simulator never advances billing.

The protected delivery tick checks due plans and pending payments. Signed-in storefront visits also check that account. An unattended schedule has not been verified with the available AWS permissions. The test-renewal button explicitly purchases one additional sandbox month. Each cycle locks the membership and uses a unique payment key before contacting the provider.

## Checkout integral

The public site uses sandbox payment services. Open [the Spanish study guide](https://vitrina.alejoanaya.dev/explination), [the interactive sequence diagram](https://vitrina.alejoanaya.dev/flow-diagram) and [the authenticated payment lab](https://vitrina.alejoanaya.dev/es/payment-lab). See the [latest test matrix and provider constraints](docs/evidence/checkout-integral.md).

The cart supports hosted WebCheckout, hosted partial payments and direct Gateway scenarios. Cards for direct sandbox scenarios are selected on the server. Never enter real payment data. Recent payments are accessible in the same browser from the cart. A pending status must be reconciled before trying another charge.

## Live URLs

| Surface | URL |
|---|---|
| Production storefront | `https://vitrina.alejoanaya.dev` |
| Production Spanish storefront | `https://vitrina.alejoanaya.dev/es` |
| Production English storefront | `https://vitrina.alejoanaya.dev/en` |
| Gen 3 default production URL | `https://la-vitrina.amplify.app` |
| Gen 3 Spanish preview | `https://preview-7qxa--la-vitrina.amplify.app/es` |
| Repository | `https://github.com/Alejandro-Agudelo-Anaya/La-Vitrina` |
| Local app | `http://localhost:3000` |

`vitrina.alejoanaya.dev` now serves the Amplify Gen 3 production environment. Production and preview each have their own managed PostgreSQL backend, Better Auth configuration, five applied migrations, and seeded inventory. The domain was moved from the legacy Amplify Hosting app after the Gen 3 production health check succeeded.

## Current Status

| Capability | Status |
|---|---|
| Bilingual responsive storefront and original raster brand | Deployed and smoke-tested |
| PostgreSQL inventory, Drizzle, RLS, and idempotent seed | Deployed in preview and production |
| Guest cart plus authenticated cart merge | Deployed and validated |
| Two-step username registration and persistent Better Auth session | Deployed and validated |
| WebCheckout order, stock reservation, return verification, and reconciliation | Deployed and sandbox-approved payment tested |
| Gateway information/interests/balance/process/query/search/actions/tokenization | Authenticated sandbox lab deployed |
| Approved, pending, and rejected evidence | Recorded from real sandbox calls |
| Membership tokenized checkout, plan, entitlement, and invoice history | Gateway signup, renewal and cancellation tested. Hosted OTP requires a reachable mailbox |
| Delivery state machine, x1/x2 time, jumps, events, and idempotent wallet credit | Deployed |
| Searchable assessment/explanation hub and downloadable diagrams | Deployed |
| Lambda delivery-tick function | Created; EventBridge rule awaits `events:PutRule` / `events:PutTargets` |
| GitHub CI and Playwright production smoke | Added and passing |

The normal storefront uses `vitrina.alejoanaya.dev`; the complete implementation guide and provider evidence are linked from `/es/explanation`, `/es/payment-lab`, and `/es/diagram`.

## Architecture

```mermaid
flowchart LR
  U[Shopper] --> N[Next.js App Router]
  N --> F[Feature UI]
  F --> S[Service Layer]
  S --> P[Placetopay Adapters]
  S --> D[Drizzle Repository]
  D --> PG[(Amplify PostgreSQL)]
  N --> A[Amplify Better Auth]
  PG --> RLS[RLS Policies]
  J[Lambda + EventBridge Scheduler] --> E[Delivery Simulation Service]
  E --> PG
```

### Main Folders

```text
src/app/                    Next.js App Router routes
src/components/             Shared UI and providers
src/features/               Feature-owned domain, UI, data, and services
src/infrastructure/         Database, auth, payment, scheduler, and storage adapters
migrations/                 Ordered Amplify PostgreSQL SQL migrations
scripts/                    Seed and validation commands
tests/                      Unit, integration, visual, and E2E tests
public/                     Raster brand and product media
docs/plans/                 Implementation, UI, and UX plans
.github/skills/             Project engineering, UI, and UX skills
```

Features do not import another feature's database schema or internals. Cross-feature behavior goes through public service interfaces.

## Technology

- Next.js 16 App Router with React Server Components
- TypeScript strict mode
- Tailwind CSS 4 and CSS design tokens
- Zod for request/domain validation
- Drizzle ORM over Amplify Gen 3 PostgreSQL
- Better Auth managed by Amplify Gen 3
- Vitest and Testing Library for unit/component tests
- Playwright for E2E and visual validation
- Phosphor Icons for commerce/utility iconography
- Motion for purposeful UI transitions

## Prerequisites

- Node.js 24.24.0 or newer (`nvm use` reads `.nvmrc`)
- npm 11 or newer
- Docker or Finch for the local Amplify backend
- AWS CLI v2 with the `amplifygen3` subcommand for cloud deployment
- An AWS profile with sufficient Amplify Gen 3 permissions for cloud operations

## Local Setup

```bash
nvm install
nvm use
npm ci
```

Initialize/start the full local stack:

```bash
aws amplifygen3 local run
```

This starts:

- Next.js development server
- Managed PostgreSQL
- Amplify auth and Data API
- Local console
- Mailpit for local auth emails

The local command injects `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY`. Do not copy these values into a committed `.env` file.

## Database and Seed

The schema is migration-driven. Never use `drizzle-kit push` or let an ORM apply schema.

```bash
aws amplifygen3 local migration list
aws amplifygen3 local migration apply
aws amplifygen3 local db lint --level error --fail-on error
AMPLIFY_BACKEND_URL=http://localhost:3001 npm run db:seed
```

The seed is idempotent and writes real rows for:

- Six categories
- Seven products
- Twenty product variants and stock levels
- Seven product media records

The local product images are documented in `public/products/README.md`. Replace demonstration media with owned/licensed catalog photography before commercial use.

## Test and Validate

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm run validate
npm run test:coverage
npm run test:e2e
```

## Measured Quality

The integrated checkout passed ESLint, type checking, 48 Vitest tests across 16 files and the Next.js production build. The Playwright suite includes 13 public checks and two optional preview tests. It covers registration, validation in both languages, cart recovery, WebCheckout test data, Gateway, membership access, mobile layout, the payment diagram and the PDF. The public checks use isolated guest carts and simulate payment failures without charging a payment method.

For the two additional browser tests, set `PLAYWRIGHT_BASE_URL` to the Amplify preview origin and run `VITRINA_SANDBOX_QA=1 npm run test:e2e`. These tests create disposable accounts and sandbox orders. Each successful Gateway order consumes one unit of preview stock. Keep the flag off on production.

Choose **WebCheckout** on the checkout screen to see the sandbox card panel. Copy the selected number and use the displayed expiry and CVV in the hosted form. Gateway uses the selected outcome on the server. Use only fictional data. [Placetopay test cards](https://docs.placetopay.dev/gateway/testing-card/).

See [integration evidence](docs/evidence/checkout-integral.md) for sandbox transactions and limitations. The earlier coverage baseline was 14.94% lines and has not been remeasured for this release.

Focused evidence is recorded in `docs/evidence/placetopay-sandbox-evidence.md`. Generated reports under `coverage/`, `playwright-report/`, and `test-results/` are ignored and must be regenerated per execution.

## Placetopay Sandbox

Use `.env.example` as a names-only reference. Placetopay credentials are server-only and must never use a `NEXT_PUBLIC_` prefix.

Implementation targets:

- WebCheckout session creation, query, cancel, transaction actions, notification verification, token collect, and token invalidation.
- Gateway information, interests, balance, direct/redirect processing, query, search, transaction actions, tokenization, and invalidation.
- Idempotent reconciliation for redirects, webhooks, pending outcomes, and network timeouts.

The detailed assessment integration guide is in `docs/placetopay-technical-assessment.md`.

## Security Rules

- Never commit Placetopay `Login`, `SecretKey`, `tranKey`, raw nonce, card number, CVV, or full provider payloads.
- Never handle payments or secrets in Client Components.
- Use RLS grants for browser/Data API access. Privileged Drizzle access stays in server-only infrastructure.
- Store money as integer minor units plus explicit currency.
- Validate stock and totals on the server; never trust client prices.
- Verify webhook signatures and authoritative transaction state before fulfillment.
- Keep cédula/address/profile data in separate protected tables.

## Amplify Deployment

The project uses Amplify Gen 3 configuration in `amplify.jsonc`:

```bash
aws sts get-caller-identity --profile amplify-student
aws amplifygen3 app list --profile amplify-student
aws amplifygen3 deploy --profile amplify-student
```

Production deployment requires explicit confirmation:

```bash
aws amplifygen3 deploy --env production --profile amplify-student
```

The `amplify-student` profile has the permissions required for the verified preview and production workflows. The first successful deployment to each environment applied four migrations; redeployments skipped the already-applied migrations. Cloud inventory is seeded with `seed.sql` through the official `backend seed` command.

```bash
aws amplifygen3 backend seed --app la-vitrina --env preview --file seed.sql --profile amplify-student
aws amplifygen3 backend seed --app la-vitrina --env production --file seed.sql --profile amplify-student
aws amplifygen3 db query --app la-vitrina --env production \
  "select count(*) from public.products" --profile amplify-student
```

### Existing Legacy Hosting Deploy

The currently assigned Amplify Hosting app can receive a static ZIP. This is a frontend-only fallback, not a substitute for the managed Gen 3 backend:

```bash
npm run build:legacy-static
```

The `out/` output is then uploaded through the Amplify `create-deployment` and `start-deployment` APIs. This mode keeps the normal Next.js SSR build unchanged.

## Commit Strategy

Use Conventional Commits and push coherent tested increments:

```text
chore: ...
feat(scope): ...
fix(scope): ...
test(scope): ...
docs: ...
```

Do not commit `.env`, `.secrets/`, `amplify.local.json`, `.amplify/`, local AWS access documents, generated browser evidence containing sensitive data, or build/test artifacts.

## Project Plans and Skills

- `docs/plans/implementation-plan.md`
- `docs/plans/ui-plan.md`
- `docs/plans/ux-plan.md`
- `.github/skills/vitrina-engineering/SKILL.md`
- `.github/skills/vitrina-ui/SKILL.md`
- `.github/skills/vitrina-ux/SKILL.md`

These are the source of truth for scope, visual direction, behavior, and engineering boundaries.
