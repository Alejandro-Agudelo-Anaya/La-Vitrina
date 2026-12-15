# Placetopay Developer Implementation Assessment

## Purpose and Scope

This assessment evaluates the ability to integrate Placetopay services, use the provided technical documentation, demonstrate transaction outcomes, and communicate implementation issues clearly to merchants.

The source assessment permits any implementation tool or language, including PHP, Java, C#, or Postman. It requests one basic payment integration, a shop/cart or payment form, evidence of approved, pending, and rejected outcomes, answers to seven conceptual questions, handling plans and client responses for four scenarios, and payment-flow diagrams for both WebCheckout and API Gateway.

The assessment asks for diagrams of both products, but does not explicitly require two separate working integrations. Choose and document one primary implementation path for the demo. WebCheckout is the lower-scope default because Placetopay hosts the payment UI; API Gateway is described here for comparison and for the required diagram. Confirm the implementation choice before building if both live flows are expected.

This is an implementation guide and requirement trace, not a verbatim copy of Placetopay's documentation. The linked vendor documentation and OpenAPI contracts remain authoritative for complete, current schemas and provider-specific requirements.

## Official References and Test Environment

### Product Documentation

- [WebCheckout overview](https://docs.placetopay.dev/checkout/)
- [How WebCheckout works](https://docs.placetopay.dev/checkout/how-checkout-works/)
- [WebCheckout authentication](https://docs.placetopay.dev/checkout/authentication/)
- [Create a WebCheckout session](https://docs.placetopay.dev/checkout/create-session/)
- [WebCheckout notifications](https://docs.placetopay.dev/checkout/notification/)
- [WebCheckout session API](https://docs.placetopay.dev/checkout/api/reference/session/)
- [WebCheckout payment actions API](https://docs.placetopay.dev/checkout/api/reference/payment/)
- [API Gateway overview](https://docs.placetopay.dev/gateway/)
- [API Gateway transaction flow](https://docs.placetopay.dev/gateway/transaction-flow/)
- [API Gateway obligations](https://docs.placetopay.dev/gateway/obligations/)
- [API Gateway authentication](https://docs.placetopay.dev/gateway/authentication/)
- [API Gateway notifications](https://docs.placetopay.dev/gateway/notification/)
- [API Gateway information, interests, and balance APIs](https://docs.placetopay.dev/gateway/api/reference/information/)
- [API Gateway transaction API](https://docs.placetopay.dev/gateway/api/reference/transaction/)
- [API Gateway additional data](https://docs.placetopay.dev/gateway/additional-data/)
- [API Gateway idempotency](https://docs.placetopay.dev/gateway/idempotency/)
- [Test cards and test values](https://docs.placetopay.dev/gateway/testing-card/)
- [Pre-authorization concepts](https://docs.placetopay.dev/payments/preauthorization/)
- [WebCheckout OpenAPI YAML](https://docs.placetopay.dev/downloads/apis/checkout/en.yaml)
- [WebCheckout Postman collection](https://docs.placetopay.dev/downloads/apis/checkout/en.postman_collection.json)
- [API Gateway OpenAPI YAML](https://docs.placetopay.dev/downloads/apis/gateway/en.yaml)
- [API Gateway Postman collection](https://docs.placetopay.dev/downloads/apis/gateway/en.postman_collection.json)

The OpenAPI files and Postman collections contain the full operation and field definitions. Check them before implementation when a field, constraint, response, or operation is not summarized in this guide.

### Sandbox Endpoints

- WebCheckout base URL: `https://checkout-test.placetopay.com/`
- API Gateway base URL supplied by the assessment PDF: `https://api-test.placetopay.com/rest`
- WebCheckout session creation: `POST /api/session`
- WebCheckout session query: `POST /api/session/{requestId}`
- API Gateway operations include `POST /gateway/information`, `POST /gateway/process`, `POST /gateway/query`, `POST /gateway/search`, and `POST /gateway/transaction`.

Use the base URLs for the supplied test account. Do not copy production endpoints or sample credentials from public documentation into this project.

### Credentials

The assessment PDF contains a sandbox `Login` and `SecretKey`. Their values are intentionally omitted from this repository. Supply them locally as `PLACETOPAY_LOGIN` and `PLACETOPAY_SECRET_KEY` or through a secret manager. Do not commit credentials, `.env` files, cardholder data, or unredacted authorization payloads. If credentials have been disclosed outside an authorized channel, request rotation.

## Product Choice: WebCheckout vs. API Gateway

| Concern | WebCheckout | API Gateway |
|---|---|---|
| Payment UI | Placetopay-hosted checkout; the merchant redirects the user to `processUrl`. | Merchant builds and controls the payment UI and sends payment data from its server. |
| Sensitive card capture | Captured by Placetopay's checkout flow. | Merchant may capture and transmit sensitive cardholder data. |
| Integration effort | Lower for a basic hosted payment flow. | Higher: merchant must implement conditional payment requirements, secure card capture, redirects, and provider-specific steps. |
| Best fit | The user can complete payment on Placetopay's hosted page. | A specific use case requires the merchant to capture sensitive details or tightly control the transaction flow. |
| Security impact | Keep API credentials on the server; never create sessions directly from browser JavaScript. | Requires HTTPS/TLS 1.2+, strict handling of card data, and PCI controls. Do not persist card number, expiry, or CVV after authorization. |

Gateway is not simply a more customizable version of the hosted checkout: it changes which system captures sensitive payment data and therefore changes the merchant's security and compliance obligations. Prefer WebCheckout for this assessment's basic flow unless a documented requirement makes Gateway necessary.

## Authentication and Request Signing

Both APIs use a per-request authentication object with `login`, `tranKey`, `nonce`, and `seed`. The `login` identifies the site. Generate fresh authentication values on the server for each request:

1. Generate a cryptographically random raw nonce.
2. Generate `seed` as the current ISO 8601 timestamp, including the timezone.
3. Base64-encode the raw nonce for the `auth.nonce` field.
4. Compute `tranKey` as `Base64(SHA-256(rawNonce + seed + secretKey))`, using the raw nonce bytes in the digest, not its Base64 text.
5. Send the JSON body with `Content-Type: application/json` over HTTPS.

The seed must be within five minutes of the server's current time. Keep clocks synchronized. Do not send the `secretKey` to the browser. Consult the language-specific examples in the official authentication pages and test the exact digest format; hash the raw SHA-256 output before Base64 encoding.

### Authentication Error Triage

| Code or message | Documented meaning / first checks |
|---|---|
| `100` | Missing or malformed UsernameToken/authentication structure. Check the `auth` object and JSON content type. |
| `101` | Site login does not exist in this environment, or the login is wrong. Verify the sandbox account and endpoint match. |
| `102` | `tranKey` digest does not match. Recheck raw-vs-Base64 nonce handling, seed, secret, SHA-256 raw output, and Base64 encoding. |
| `103` | Seed is more than five minutes away from server time. Check timezone and clock synchronization. |
| `104` / `105` / `106` | Site inactive, expired, or credentials expired; escalate to the account owner/support rather than changing request signing blindly. |
| `107` | UsernameToken structure does not conform to the expected security profile. |
| `Autenticación mal formada` | Often means a missing or malformed `login`, `tranKey`, `seed`, or `nonce`, or the request is not sent as JSON with `Content-Type: application/json`. Inspect a redacted server-side request. |

## WebCheckout Integration

### Basic Session Lifecycle

1. The customer selects products and starts checkout in the merchant's shop.
2. The merchant server creates a local order/payment record and sends `POST /api/session` to the WebCheckout sandbox.
3. The request includes `auth`, a basic `payment`, `ipAddress`, `userAgent`, and a `returnUrl`. A basic `payment` includes a merchant `reference`, `description`, and `amount` (`currency` and `total`). Use the session API contract for exact field rules.
4. WebCheckout returns a `requestId` and `processUrl`. Store the `requestId` against the local order and set the local state to `PENDING` before redirecting the customer.
5. Redirect the customer to `processUrl`. Placetopay collects the payment details.
6. The customer may return to `returnUrl`; this browser redirect is not authoritative proof of payment.
7. Process the asynchronous notification and/or query `POST /api/session/{requestId}` with fresh `auth`. Confirm the state server-to-server before marking an order as paid.
8. Apply business rules from the verified session and payment results. Do not assume a session and a payment attempt are the same entity.

The session `expiration` is optional. If supplied, use an ISO 8601 timestamp at least five minutes after creation; the documented default is 30 minutes. `locale` is optional and uses language-country format such as `es_CO` or `en_US`.

### Session and Transaction Identifiers

- `requestId` is the Placetopay-assigned identifier of a WebCheckout session. Persist it as the correlation key for session queries and notifications.
- A session can contain multiple payment attempts, for example when an earlier attempt is rejected and the customer retries. Those attempts remain associated with the same session `requestId`.
- A `requestId` is not a merchant order reference, payment authorization code, or Gateway `internalReference`.
- Use a unique merchant `payment.reference` for each logical order and persist any payment `internalReference` returned by the query response when later payment-level operations require it.

### Session States

Session states are not interchangeable with individual transaction states:

| Session state | Meaning |
|---|---|
| `PENDING` | The session is not finished. The user, merchant, or gateway may still need to act; it is also possible to retry after a rejected attempt. |
| `APPROVED` | The payment process completed successfully. |
| `REJECTED` | The user cancelled, the merchant cancelled where supported, or the session expired without an approved payment. |
| `APPROVED_PARTIAL` | A partial-payment session has at least one approved payment but the requested total is not fully paid yet. |
| `PARTIAL_EXPIRED` | A partial-payment session expired after collecting less than the requested total. |

For a basic payment session, expect `PENDING`, `APPROVED`, or `REJECTED`; do not implement partial-payment behavior unless it is explicitly added to scope. A transaction can have its own state inside the session. A request-level `OK` only means the API request was processed; it does not mean the payment was approved.

### WebCheckout Notifications

Configure a merchant notification URL according to the account/API setup. The documented session notification contains `status`, `requestId`, `reference`, and `signature`.

- Require a publicly reachable HTTPS endpoint using TLS 1.2 or 1.3.
- Validate the notification signature server-side. The current guide recommends SHA-256: `SHA-256(requestId + status.status + status.date + secretKey)`. Older unprefixed signatures may use SHA-1; prefer SHA-256 and follow the migration guide.
- Match `requestId` and `reference` to a session/order created by this merchant before processing the message.
- Query the session when transaction details are needed or when the notification cannot be reconciled with local state.
- Notifications are sent once; the documented WebCheckout webhook is not retried. Return an HTTP 2xx quickly and perform slow business work asynchronously.
- Design the handler to tolerate duplicate delivery even though duplicates are described as rare. Store processed event/signature identifiers or use an idempotent state transition.
- A notification for a recurring payment can omit `requestId` and include `internalReference` and `recurring` details; do not treat it as a normal session notification.

Do not fulfill an order solely because a browser reached `returnUrl` or because an unverified webhook body says `APPROVED`.

### Other WebCheckout Capabilities (Not Required for Basic Scope)

- Partial payments use `payment.allowPartial`; they permit multiple transactions and add `APPROVED_PARTIAL` and `PARTIAL_EXPIRED` outcomes. The documented flow does not support taxes in partial payments.
- Recurring payment schedules use `payment.recurring` and can create scheduled charges. The official guide documents retry and cancellation behavior; review it before enabling recurring charges.
- A subscription flow tokenizes a payment method with the customer's explicit consent. The resulting token is queried from the session and can be used for later collections.
- `skipResult: true` sends the user to `returnUrl` without the hosted result screen; it does not remove the need to query/verify status.
- A session can be cancelled only if it has no approved payment and no payment currently being processed. Cancellation is irreversible; a session with an approved payment requires a refund operation instead.
- Checkout retry limits apply to rejected payment/tokenization attempts within one session; a new session has its own counter.
- Pre-authorization, dispersion, and confirmation flows have additional constraints and are outside the basic payment implementation unless explicitly required.

## API Gateway Integration

### When Gateway Is Appropriate

Use Gateway only when a requirement makes a merchant-controlled payment UI or direct sensitive-data capture necessary. Its documentation calls out use cases such as proprietary recurring billing, IVR/call-center capture, multiple transactions using the same cardholder information, or a non-HTML mobile interface. If the cardholder can enter sensitive information in WebCheckout, use the hosted flow instead.

Gateway card capture must take place over HTTPS with a trusted certificate and TLS 1.2 or later. Do not store card number, expiration date, or CVV after the authorization request. Tokenization is available for future charges; protect tokens as credentials. Gateway integrations may require Placetopay certification.

### Direct Payment Flow

1. Capture the payment details in the merchant's secure UI and submit them only to the merchant server over HTTPS.
2. Call `POST /gateway/information` with the payment context and instrument. Use the response to determine the selected provider/service and conditional requirements.
3. Respect information response flags: show available credits when returned; request a pocket when `requirePocket` is true; request/validate postal code when `requireAvs` is true; perform account verification when `accountVerification` is true; calculate and display interest when `displayInterest` is true; complete the OTP generation/validation steps when `requireOtp` is true. Use balance service only when `requireBalance` is true.
4. Submit `POST /gateway/process` with `auth`, required `payer`, `instrument`, and `payment`, plus conditional fields collected from the information step. `buyer` is optional but recommended. Include `ipAddress` and `userAgent` where available, and `notificationURL` to receive asynchronous updates.
5. Persist the merchant reference, `internalReference`, transaction state, and authorization value when returned. The authorization value may be required for later operations such as a refund/reversal.
6. If the status is `PENDING`, query `POST /gateway/query` using `internalReference` at a controlled interval (the docs suggest every five minutes) until a final state is reached.

The response from `/gateway/information` may contain `provider`, `serviceCode`, card types, credits, OTP/CVV/3DS requirements, pockets, AVS rules, bank lists, and other conditional requirements. These values depend on the payment instrument, provider, and site configuration; do not hard-code one provider's requirements as universal.

### Redirect Payment Flow

For a redirect instrument, call `/gateway/information` with the relevant instrument and inspect `requireRedirection` and `bankList`. Present the returned bank choices. Submit `/gateway/process` with the selected bank; the response contains the redirect `processURL`. Send the customer there, accept the return to the merchant's `returnURL`, and query the transaction status server-to-server. The return redirect itself is not a final payment confirmation.

### Timeouts, Pending Transactions, and Duplicate Protection

- Store `internalReference` for every accepted process response. Use `/gateway/query` to check a known transaction and stop polling when it reaches a final state such as `APPROVED`, `REJECTED`, or `FAILED`.
- If a network/service failure means `/gateway/process` returned no usable response, do not immediately submit the same charge again. Call `/gateway/search` with the original merchant `reference` and `amount` to find out whether the transaction was created and recover its internal reference.
- Gateway supports `idempotenceKey` on the authorization request. It must identify one logical payment attempt and be up to 32 alphanumeric characters. Reusing the same key returns the original result (documented as HTTP 208 on a repeat) and will not create another transaction, even if other fields differ. The merchant is responsible for defining a key that neither merges separate valid charges nor permits duplicates.
- Idempotency is an additional duplicate-control measure; it does not replace the documented query/search recovery flow.

### Gateway Notifications

Send `notificationURL` with the process request. The notification identifies the transaction with `internalReference` and merchant `reference`; validate the signature before changing order state, then query the transaction if more detail is needed.

The Gateway notification page describes a signature based on `SHA-256(internalReference + status.status + secretKey)`. The page also has differing descriptions of whether the signature is carried in the JSON body or an `X-Signature` header. Verify the exact sandbox delivery contract before implementing the parser; reject unauthenticated notifications. Make processing idempotent and return promptly.

## Transaction Statuses and Result Handling

The assessment requires evidence of approved, pending, and rejected outcomes. Gateway documentation also identifies `FAILED` and, for specific flows, statuses such as `PENDING_CONFIRMATION` and `PENDING_PROCESS`.

| Status | Practical meaning |
|---|---|
| `APPROVED` | The transaction was approved. Fulfill only after verifying the authoritative server-side result. |
| `PENDING` | The provider has not resolved the transaction yet. Keep the order unpaid, query/await notification, and do not submit a duplicate charge. |
| `REJECTED` | The transaction was declined/cancelled. Show a safe message and allow a new attempt according to business rules. |
| `FAILED` | A processing/system failure occurred. Query/reconcile before retrying if the original result is uncertain. |
| `PENDING_CONFIRMATION` | A confirmation-flow transaction is awaiting a merchant confirm/cancel action; this is not an ordinary approved payment. |
| `PENDING_PROCESS` | A dependent transaction is waiting for another operation, for example within some dispersion flows. |

Status values are context- and operation-dependent. Preserve the raw provider status/reason/message for diagnostics, map them to a small internal order state, and do not confuse API request status `OK` with transaction status `APPROVED`.

### Sandbox Evidence

The official [test-card page](https://docs.placetopay.dev/gateway/testing-card/) lists sandbox-only cards and behaviors. It states that expiration/CVV can generally be any valid values unless a row specifies otherwise. Confirm the card/provider combination supported by the assigned sandbox before testing.

Examples listed by the official test-card guide include:

| Expected outcome | Example test card |
|---|---|
| Approve | `4110760000000081` |
| Reject | `4110760000000016` |
| Pending, later approved | `4110760000000073` |
| Pending, later rejected | `4048370000000037` |

Use only published test data in the sandbox. Never use real card data. Capture redacted request/response evidence, timestamps, merchant reference, provider transaction/session ID, final state, and the UI outcome. Do not publish auth digests, secret keys, CVV values, or full production-like personal data.

## Conceptual Questions: Evidence-Based Answers

### 1. What Is `RequestId`, What Is It For, and When Does It Repeat?

`requestId` is the unique identifier Placetopay assigns to a WebCheckout session. The merchant stores it to query the session and correlate the browser return and webhook with the local order. A session can contain multiple payment attempts, so the same `requestId` applies to those attempts and remains the session identifier across repeated queries/notifications. It is not the Gateway `internalReference` for an individual transaction and is not a merchant idempotency key.

### 2. What Are the Transaction States?

For the basic flow, explain `APPROVED` (approved), `PENDING` (not resolved; continue reconciliation), `REJECTED` (declined/cancelled), and `FAILED` (processing/system failure). Also explain conditional states such as `PENDING_CONFIRMATION` (merchant action required) and `PENDING_PROCESS` (waiting on a dependent operation). WebCheckout sessions have their own states, including `APPROVED_PARTIAL` and `PARTIAL_EXPIRED` for partial-payment sessions. Use the transaction/session context and the provider response; do not treat all statuses as one flat enum.

### 3. What Is Pre-Authorization?

Pre-authorization reserves funds without capturing them immediately. The usual stages are **Check-in** (reserve), optional **Re-authorization** (adjust the reserved amount), then **Checkout** (capture the final amount) or release the hold. Keep the same currency and original reference across operations and use the latest `internalReference`/authorization data. For example, a hotel can reserve an estimated amount at check-in, adjust it for additional services, and capture the final bill at checkout. It is not a basic sale and cannot be combined with certain flows such as dispersion or mixed payment; verify provider-specific limits and expiry windows.

### 4. Subscription vs. Recurring Charge

A **subscription/tokenization** stores a payment instrument for future merchant-initiated charges, with the customer's explicit consent. A **recurring charge** is a scheduled series of charges on a defined periodicity/interval. A token can be the instrument used for a later recurring charge, but tokenization itself is not the same as scheduling or executing recurring payments. Review retry, cancellation, consent, and risk rules before enabling either feature.

### 5. API Gateway vs. WebCheckout

WebCheckout hosts the payment UI and redirects the customer to Placetopay; it minimizes merchant handling of sensitive card data and is the recommended basic integration. Gateway exposes direct transaction APIs for a merchant-controlled experience; it gives more control but may require the merchant to capture card data and assume stricter PCI/security responsibilities. Choose based on whether hosted checkout meets the requirement, not just on UI preference.

### 6. What Is Dispersion Used For?

Dispersion splits one payment among configured destinations/sites or agreements, potentially using different providers. The total of the split amounts must match the payment total and currencies must match. WebCheckout's documented dispersion flow disallows partial payments and pre-authorization. Gateway models a parent transaction and child transactions; pending/failing children affect the parent outcome, so it requires additional reconciliation. It is outside this assessment's basic payment scope.

### 7. What Is a Notification For?

A notification is a server-to-server asynchronous update from Placetopay when a session/transaction changes or finishes. It helps the merchant learn about outcomes even if the customer closes the browser or the provider takes time to resolve. Validate its signature, correlate it to a locally created record, process it idempotently, and query the authoritative session/transaction when needed. It supplements rather than replaces status queries and browser redirects.

## Implementation Requirements and Acceptance Criteria

### Required Deliverables

- A shop with a cart or payment form.
- A basic Placetopay payment integration using the test environment.
- Source code and clear documentation of the API calls and minimum input parameters.
- Evidence for approved, pending, and rejected outcomes.
- A GitHub resource/repository containing the shop.
- Evidence of requests sent to the Placetopay service.
- Answers to all seven conceptual questions.
- Handling plans and client responses for all four implementation scenarios below.
- A payment flow diagram for each product: User, Merchant, and Placetopay participants for WebCheckout and API Gateway.

### Acceptance Checklist

- [ ] A user can submit an order and start the chosen payment flow.
- [ ] The chosen product and reasons for that choice are documented; both products are represented in diagrams.
- [ ] API calls are made server-side with fresh authentication and sandbox configuration.
- [ ] The application persists a local order, merchant reference, and Placetopay correlation identifier before redirecting/processing.
- [ ] Browser return, notification, and final status are handled separately.
- [ ] An order is fulfilled only after server-side status verification.
- [ ] Pending and ambiguous network outcomes are reconciled without duplicate charging.
- [ ] Approved, pending, and rejected cases are reproducible and evidenced.
- [ ] The repo contains no credentials, CVV, real cardholder data, or unredacted secrets in logs/screenshots.
- [ ] Setup, environment variables, API flow, status mapping, and test procedure are documented.
- [ ] The GitHub URL and request/response evidence are included in the final submission.

## Implementation Analyst Scenarios

For each situation, state the internal actions and write the response to the merchant. Be empathetic, precise, and proactive. Do not claim a root cause until verified. Request timestamps, references, and redacted payloads; never request a secret key or full card data over email/chat.

### Scenario 1: Authentication Error 102 and Cancellation Risk

**Situation:** Since yesterday, transactions have failed with `Authentication Failed 102`. The merchant is strategically important and wants to cancel the service because of the disruption.

**Management plan:** Treat as high priority; acknowledge the business impact and cancellation risk; open/coordinate an incident with engineering/support; collect time range, affected merchant references, request IDs, environment/endpoint, and redacted requests; verify login/environment pairing, auth object, nonce/digest algorithm, seed/timezone, and recent credential/configuration changes; provide a tested workaround only if approved; send time-bound updates and confirm recovery with a test transaction.

**Suggested client response:**

> We understand that the interruption since yesterday is affecting your operation, and we are treating this as a priority. We have escalated the authentication failures for a focused review. Please share a few affected references, timestamps with timezone, and a redacted request sample; do not send your SecretKey or card data. We will provide our next update by [time] and confirm the result with you before closing the incident.

### Scenario 2: CLARO and “Malformed Authentication”

**Situation:** Since 7:00 a.m. today, merchant CLARO has been unable to process transactions. It reports `Malformed Authentication`, with significant impact on end users and reputation.

**Management plan:** Declare a high-impact incident; confirm scope, start time, endpoint/environment, and whether all payment methods are affected; inspect server-side request serialization and `Content-Type: application/json`; verify that `auth.login`, `auth.tranKey`, `auth.nonce`, and `auth.seed` are present in the correct JSON structure; check recent deployments, secret rotation, clock drift, and TLS; escalate to Placetopay support with redacted evidence; communicate an owner, next update time, and verified restoration status.

**Suggested client response:**

> We recognize the impact this is having on CLARO's customers. We have opened a high-priority investigation and are checking the authentication payload, request format, environment, and recent changes with our technical team. Please send affected references and timestamps plus a redacted request/response; never include the SecretKey, CVV, or full card number. We will update you by [time] and keep the case open until a successful end-to-end transaction is confirmed.

### Scenario 3: Sunshine Needs a Different Explanation

**Situation:** Sunshine remains confused after several explanations and asks for a new way to understand the service so the project can proceed. The merchant is frustrated but remains constructive.

**Management plan:** Pause and ask which step is unclear; identify the merchant's existing workflow and technical audience; replace repeated explanations with a short tailored sequence diagram, one concrete example, a guided demo, and written decisions/action owners; use a teach-back check; agree on a follow-up milestone and keep the tone collaborative.

**Suggested client response:**

> Thank you for telling me where the explanation is not landing. Let us approach it differently: I will map the payment flow to Sunshine's current process, then walk through one concrete transaction step by step. Could you point me to the step that is least clear? After the walkthrough, we can confirm the remaining decisions and owners together so the project can move forward with confidence.

### Scenario 4: Escalated and Abusive Conversation with Sunshine

**Situation:** In the same project, Sunshine is extremely angry and rude, questions the analyst's competence, and threatens cancellation because expectations and understanding have not been met.

**Management plan:** Stay calm and do not mirror the tone; acknowledge the missed expectation and business impact without arguing; set a respectful boundary if personal attacks continue; bring in the account/project lead; establish a single owner and written recovery plan with dates, dependencies, and decisions; document facts and commitments; escalate service-risk concerns while keeping the focus on resolution.

**Suggested client response:**

> I can hear how serious this has become for Sunshine, and I am sorry that our work has not met your expectations. I want to focus on a concrete recovery plan: today we will confirm the open integration questions, assign an owner to each item, and agree on a delivery date and the next review. I will involve our project lead so you have clear accountability. I also want us to keep the conversation respectful so we can resolve the issue effectively.

## Payment Flow Diagrams

These are implementation-level summaries of the documented flows. Exact required fields and provider-specific branches must be checked against the OpenAPI contract and the selected sandbox configuration.

### WebCheckout

```mermaid
sequenceDiagram
    actor User
    participant Shop as Merchant shop
    participant Server as Merchant server
    participant Checkout as Placetopay WebCheckout
    User->>Shop: Select items and submit order
    Shop->>Server: Request payment session
    Server->>Server: Create local order as PENDING
    Server->>Checkout: POST /api/session with auth and payment
    Checkout-->>Server: requestId and processUrl
    Server->>Server: Store requestId against order
    Server-->>Shop: Return processUrl
    Shop-->>User: Redirect to processUrl
    User->>Checkout: Complete hosted payment
    Checkout-->>User: Redirect to returnUrl
    par Asynchronous notification
        Checkout->>Server: Notify requestId, reference, status, signature
    and Status verification
        Server->>Checkout: POST /api/session/{requestId}
        Checkout-->>Server: Authoritative session and payment details
    end
    Server->>Server: Verify signature, reconcile state, apply idempotent rules
    Server-->>Shop: Show confirmed outcome
```

### API Gateway: Direct and Redirect Methods

```mermaid
sequenceDiagram
    actor User
    participant Shop as Merchant shop
    participant Server as Merchant server
    participant Gateway as Placetopay API Gateway
    User->>Shop: Start payment
    Shop->>Server: Submit payment intent
    Note over User,Server: Direct method: sensitive fields require secure capture and PCI controls
    Server->>Gateway: POST /gateway/information
    Gateway-->>Server: Provider/service and conditional requirements
    Server->>Server: Collect required choices (credit, AVS, OTP, etc.)
    Server->>Gateway: POST /gateway/process
    alt Direct payment
        Gateway-->>Server: Status and internalReference
    else Redirect payment
        Gateway-->>Server: Redirect processURL and transaction reference
        Server-->>Shop: Return processURL
        Shop-->>User: Redirect to provider
        User->>Gateway: Complete provider flow
        Gateway-->>User: Return to merchant returnURL
    end
    Gateway-->>Server: notificationURL update, when configured
    Server->>Gateway: POST /gateway/query by internalReference
    Gateway-->>Server: Current transaction status
    Server->>Server: Reconcile without duplicate charge
    Server-->>Shop: Show confirmed outcome
```

## API Evidence and Logging

For each test, record the scenario, timestamp/timezone, merchant reference, product/endpoint, request ID or internal reference, redacted request fields, response HTTP status, provider transaction state/reason, notification/query result, and displayed shop outcome. Remove `SecretKey`, `tranKey`, raw/encoded nonce, full PAN, CVV, and personal data before sharing evidence. Keep logs server-side and restrict access.

For Gateway, capture the information response and any conditional branch taken. For timeouts, show the `/search` reconciliation rather than an unverified duplicate `/process` request. For WebCheckout, show session creation, redirect, return, notification validation, and final session query.

## Source Assessment Scenarios and Deliverables

The original PDF is `Prueba analista de implementación rol desarrollador nivel 1_V1_28012026.pdf` (two pages). The requirements captured above correspond to its four sections: basic integration; seven conceptual questions; four merchant-support cases; and diagrams with User, Merchant, and Placetopay participants for both WebCheckout and API Gateway.

## Documentation Coverage and Limits

The linked product guides, authentication pages, lifecycle/transaction-flow guides, session/payment/transaction/information API references, notifications, idempotency, testing cards, and pre-authorization concept page were reviewed to produce this implementation guide. The vendor documentation includes many optional products, provider-specific fields, and large OpenAPI schemas that are not all needed for a basic payment assessment; those are intentionally referenced through the official OpenAPI and Postman links rather than copied here. Re-check the live contracts before implementation because provider behavior and schemas can change.