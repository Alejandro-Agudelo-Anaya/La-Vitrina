---
name: vitrina-engineering
description: 'Implement, test, review, or refactor Vitrina features with Next.js App Router, TypeScript, Tailwind, Amplify Gen 3 PostgreSQL, Better Auth, Drizzle ORM, Zod, Placetopay, TDD, feature-based organization, service layers, and semantic commits.'
argument-hint: 'Describe the feature, bug, or architecture task to implement'
user-invocable: true
---

# Vitrina Engineering

## Use This Skill

Use for implementation, architecture decisions, tests, payment integrations, database changes, auth, deployment preparation, code review, and refactoring in this project.

Always read [the implementation plan](../../../docs/plans/implementation-plan.md) before changing a feature boundary. Treat the latest code and official dependency documentation as higher authority than examples.

## Engineering Principles

1. Start with a failing behavior-level test for the feature's smallest meaningful contract.
2. Keep domain rules pure and framework-independent.
3. Use a feature-based `src/features/*` organization and a service layer at external/system boundaries.
4. Keep React components focused on rendering and user interaction; move persistence, payment, auth, and policy rules to server services.
5. Validate all input with Zod at routes, forms, server actions, payment adapters, env loading, and background jobs.
6. Use Drizzle with Amplify Gen 3 managed PostgreSQL. Do not attempt SQL/Drizzle operations through DynamoDB.
7. Treat money as integer minor units plus explicit currency; never trust client prices, stock, totals, membership entitlement, or payment state.
8. Use transactions and idempotency for cart checkout, stock, payment reconciliation, wallet credits, and time simulation.
9. Keep auth and sensitive payment work server-side. Client components receive only safe DTOs.
10. Prefer Server Components for data reading and Client Components only for stateful interaction.
11. Commit coherent passing increments using Conventional Commits; never include secrets or generated sensitive evidence.

## Workflow

1. Read the plan, nearest feature files, and its tests. State one falsifiable hypothesis about the behavior.
2. Define Zod schemas/types and a test for the contract.
3. Run the narrow failing test.
4. Implement the smallest domain/service change.
5. Run the same narrow test immediately.
6. Add repository/API/UI wiring only after the domain behavior passes.
7. Validate focused lint/type tests, then the feature E2E path.
8. Inspect diff for secrets, untranslated internal text, unrelated files, and architecture leakage.
9. Commit when the phase is coherent and checks pass. Push as requested.

## Next.js Rules

- Use App Router, route handlers, Server Components, and server-only modules.
- Keep secrets behind `server-only` boundaries.
- Stream long data where it improves perceived and real performance.
- Use stable route segment params and generate metadata from localized product/content data.
- Do not call Placetopay from browser components.
- Add loading, error, empty, unauthorized, and not-found states to feature-complete routes.

## Amplify and Data Rules

- Use separate preview/production Amplify backend branches.
- Apply domain tables and RLS through SQL migrations.
- Keep Drizzle schemas aligned with committed migrations and add a schema-drift check.
- Read a signed-in user in server code; use privileged backend access only for scheduled/service jobs.
- Test RLS from user and anonymous contexts.
- Use local Amplify Docker services for repeatable integration tests before cloud deployment.
- Scheduled jobs use Lambda + EventBridge Scheduler; put state transition logic in a reusable service tested without AWS.

## Auth Rules

- Registration UI is two-step and has no email field.
- Use username/password sign-in and persistent sessions.
- Better Auth's username endpoint may require an internal base identity; generate a server-only non-deliverable identity if needed, never ask the shopper for it.
- Store cédula, names, and address in separate profile/address tables, not in auth tokens.
- Merge guest carts after sign-in in a single idempotent service operation.

## Payment Rules

- All provider access is behind a `PaymentProvider` interface and a Placetopay adapter.
- Separate browser return, webhook reception, and authoritative status query.
- Verify webhook signatures and then query transaction/session detail when state is uncertain.
- Store sanitized request/response evidence; never store or expose secrets, full card data, CVV, raw nonce, or generated `tranKey`.
- Reconcile pending/timeout states via query/search. Never blindly retry a possibly successful charge.
- Use stable idempotency keys owned by business logic.
- Map provider states to internal enums without losing raw reason/message for diagnostics.

## Time Simulation Rules

- Persist a simulation clock and append-only events.
- Seed the random generator for repeatable tests and show the seed in evidence.
- Apply transitions and wallet entries atomically.
- A month/year jump previews affected orders and memberships before commit.
- Label simulated data and distinguish it from a real Placetopay transaction timestamp.
- Never claim to move Placetopay's own provider clock.

## Test Requirements

- Unit: pure domain functions, Zod schemas, money, state machines, signature generation.
- Integration: Drizzle, RLS, webhooks, idempotency, stock, wallet ledger, scheduler service.
- Component: forms, cart, timeline, controls, premium gates.
- E2E: guest checkout, registration/login, premium, payment outcomes, tracking, simulation, i18n/theme, explanation and diagram.
- Visual: required desktop/mobile screenshots and `prefers-reduced-motion`.

## Definition of Done

A feature is done when its tests pass, UI states are complete, access boundaries are enforced server-side, translations exist in Spanish and English, dark/light modes work, docs are updated, and no secret or sensitive data appears in the diff.
