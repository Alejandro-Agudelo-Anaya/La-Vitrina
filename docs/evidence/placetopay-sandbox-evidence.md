# Placetopay Sandbox Evidence

All values below are sandbox identifiers. Authentication keys, nonce values, `tranKey`, CVV, and full card payloads are intentionally omitted.

## WebCheckout Basic Payment

A fresh hosted session was created from Vitrina and completed with a published sandbox-approved card.

- Session request ID: `3985022`
- Merchant result page: `/es/checkout/result?order=0f26c5d4-0378-4493-8f7b-c4eb844a3781`
- Hosted status: `Transacción Aprobada`
- Provider reason: `00`
- Receipt shown by Placetopay: `929331303333`
- Vitrina reconciliation: payment `approved`, order `paid`, delivery `paid`
- PostgreSQL inventory result: available stock decreased and reserved stock remained consistent with other pending test reservations.

Evidence is generated from an actual Placetopay sandbox interaction. No real card or money was used.

## Gateway Outcome Matrix

The authenticated payment lab called Gateway against the supplied sandbox endpoint using official test-card behavior.

| Scenario | Status | Reason | Internal reference |
|---|---|---|---|
| Approved | `APPROVED` | `00` | `1600034441` |
| Rejected | `REJECTED` | `05` | `1600034442` |
| Pending | `PENDING` | `?-` | `1600034443` |

Each operation returned HTTP 200 from Vitrina and a redacted provider response. Raw auth/card fields never reached the browser.

## Pending WebCheckout Reconciliation

- Session request ID: `3984963`
- Vitrina result: `Seguimos verificando`
- HTTP result: 200
- Regression covered: Placetopay can return `payment: null` while a session is pending.

## Advanced Session Coverage

- Partial-payment session: `requestId 3985028`, request status `OK`, process URL returned.
- Preauthorization session: sandbox returned HTTP 400. Vitrina preserves this as a capability/configuration outcome rather than claiming the supplied site supports it.
- Recurrence, token subscription, dispersion, and confirmation session creation are exposed in the authenticated payment lab; provider acceptance remains dependent on the assigned sandbox site's enabled features.

## Membership Tokenization Observation

A fresh Vitrina+ hosted session was created successfully. When the user chose to save the payment method, the sandbox requested an OTP at the entered email. The public sandbox OTP values did not validate that device verification for a `.invalid` address, so the session was cancelled rather than inventing a token. The production code requires a real reachable inbox when tokenization consent is selected and only reconciles the returned provider data.

## Automated Evidence

Current focused validation covers:

- 33 Vitest assertions at the last full run.
- Money, product schema, catalog filtering, cart merge rules, auth registration, Placetopay auth/notification, membership entitlement, scheduler auth, and delivery state.
- Next.js production build with dynamic cart, checkout, auth, payment lab, tracking, simulation, learning, and diagram routes.
- PostgreSQL migration lint and RLS checks in preview and production.
- Real preview and production HTTP/asset checks through `vitrina.alejoanaya.dev`.
