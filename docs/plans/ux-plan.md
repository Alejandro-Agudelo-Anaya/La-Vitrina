# Vitrina UX Plan

## Experience Principle

Make the most complex parts of the platform feel simple without hiding what happened to the user's order or money. The storefront should reward exploration; checkout should reduce decisions; order tracking should create trust; the simulation lab should make time understandable; the learning hub should expose implementation detail without overwhelming normal shoppers.

## Primary Audiences

1. Guest shopper: discovers products, builds a cart, and wants a trustworthy checkout without forced registration.
2. Registered shopper: creates a username account, tracks orders, stores addresses, and uses wallet credit.
3. Premium member: expects clear exclusive access, renewal history, and honest entitlement states.
4. Evaluator/teacher: needs to inspect Placetopay flows, concepts, evidence, architecture, and diagrams.
5. Developer: needs reproducible setup, seeded data, tests, and deployment instructions.

## Information Architecture

```text
Store
  Home
  Shop
    Category
    Search and filters
    Product detail
  Membership
  Cart
  Checkout
    Delivery and contact
    Payment choice
    Provider redirect/processing
    Result verification
Account
  Profile
  Addresses
  Orders and tracking
  Wallet
  Membership and billing
  Time lab
Learn
  Explanation
  Diagram
```

The default navigation prioritizes product discovery, premium membership, account, and cart. Technical explanations are reachable through a persistent “How it works” entry but do not clutter the purchase path.

## Core Shopper Flows

### Guest Purchase

1. Search/browse from a fast catalog.
2. Select valid variants and add to cart.
3. Review cart with stock and price confirmation.
4. Enter delivery/profile information in a short form.
5. Choose payment method in plain language; recommended default is hosted secure payment.
6. See a clear handoff explanation before leaving for WebCheckout.
7. Return to a pending verification page, never a false instant-success screen.
8. See approved, pending, or rejected outcome with an appropriate next action.

UX rule: do not force account creation to browse or begin checkout. Offer username registration as a two-step benefit after the order can be safely associated.

### Registration

Step 1: names, family names, cédula/identification, mobile, city, address, address detail, and delivery notes. Explain why each field is needed.

Step 2: username, password, password confirmation, and agreement. Username availability is checked without revealing whether another person exists outside the validation response. No email field is shown.

After completion, create the real persisted user and session immediately, associate the current cart/order where possible, and remain signed in.

### Login

Username + password, clear invalid-credential response, rate limiting, remember-session behavior, and a useful but not revealing error. Do not distinguish “username exists but password is wrong.”

### Premium Membership

1. Show what membership unlocks with a concrete product/benefit preview.
2. Explain billing period and price before any provider handoff.
3. Obtain explicit consent for recurring/tokenized payment if applicable.
4. Verify entitlement server-side.
5. Show current plan, renewal, invoice history, and cancellation consequences in ordinary business language.

Do not unlock premium content from a client flag. A product can visibly advertise exclusivity without revealing protected purchase controls/data.

### Order Tracking

Show:

- Order reference and product summary.
- Current milestone and next expected transition.
- ETA and ETA confidence/delay explanation.
- Chronological events with localized dates.
- Carrier/delivery context at a demo-friendly level.
- Delay and failure messaging without blame or false certainty.
- Wallet credit outcome when a delivery fails and refund terms are applied.

The visual timeline must derive from persisted events. Motion only reinforces committed state.

## Time Machine UX

Controls belong inside the signed-in account/order lab, clearly labeled as a simulation. Use a segmented control for x1 and x2, plus direct jump buttons such as 30 days, 90 days, and 1 year. A custom jump value is constrained and previewed.

- x1: one simulated day per real minute.
- x2: two simulated days per real minute.
- Jump: commit a bounded period in a single server transaction/event batch.
- Show current simulated date, real clock, affected orders/memberships, and an event preview before confirmation.
- Provide reset for demo data and a read-only audit trail.
- Mark generated membership invoices and delivery events as “Simulation” so they are not confused with real Placetopay transactions.

The simulator must explain that advancing Vitrina's clock cannot advance a provider's real billing clock. A user can generate local preview history but live provider charges still require sandbox transactions.

## Payment UX

Default purchase language:

- “Secure checkout” instead of “WebCheckout endpoint”.
- “Direct card checkout demo” instead of “Gateway process route”.
- “Reserve your amount” instead of “check-in pre-authorization”.
- “Update reservation” and “Capture/release reservation” as guided advanced actions.
- “Save payment method” instead of “tokenize instrument”.
- “Split payment destinations” instead of “dispersion”.
- “Confirm this payment” instead of “PENDING_CONFIRMATION action”.

Raw provider terms remain available in the explanation/lab with paired definitions. The advanced lab must show enough evidence to teach implementation while the main checkout remains clean.

### Status Presentation

| Provider state | Shopper wording | Primary action |
|---|---|---|
| `PENDING` | “We are confirming your payment” | Wait/query; leave page or receive update |
| `APPROVED` | “Payment confirmed” | View order |
| `REJECTED` | “Payment was not approved” | Try another method or edit cart |
| `FAILED` | “We could not verify this attempt” | Reconcile before retrying |
| Ambiguous timeout | “Checking whether the payment was created” | Wait; do not blindly resubmit |

Always display a correlation reference for support and avoid exposing secret identifiers or full technical responses to ordinary shoppers.

## Error and Recovery UX

- Preserve form inputs and cart after validation errors.
- Use actionable inline errors and a short top-level summary.
- Explain that duplicate payment attempts are prevented when the provider state is unknown.
- On provider timeout, show a reconciliation state and server-confirm the original attempt before allowing another.
- On inventory changes, identify the affected item and preserve the rest of the cart.
- On delayed delivery, move ETA honestly and show the reason class.
- On failed delivery, explain wallet credit, available balance, and how it can be applied in checkout.

## Learning Experience

The `/explanation` page behaves like an interactive study guide, not a wall of text.

- Sticky module sidebar and compact mobile drawer.
- Concept search across titles, summaries, Spanish/English terms, and tags.
- Reading progress and clear section status.
- Short “In 30 seconds” summaries followed by deeper implementation detail.
- Tabbed examples for WebCheckout/Gateway and customer/analyst views.
- Animated sequence diagrams with reduced-motion fallback.
- Downloadable diagram assets from `/diagram` and copyable scenario answers.
- Internal links from the diagram to the matching explanation section.
- No uncensored credentials or sensitive payloads.

## UX Research and Testing Questions

1. Can a first-time visitor find a product and add a valid variant in under one minute?
2. Does the checkout handoff clearly explain where payment data is handled?
3. Does a pending payment avoid communicating false success?
4. Can a member understand premium benefits and renewal state without technical terms?
5. Can a logged-in user find the delivery timeline and next expected event quickly?
6. Can the time jump explain affected entities before commitment?
7. Can a reviewer find the seven answers and four merchant scenarios through search?
8. Do both locales and themes preserve all labels, controls, and purchase semantics?

## Usability and Accessibility Acceptance Criteria

- Core tasks pass keyboard-only testing.
- Forms have programmatic labels, autocomplete, inline errors, and focus on summary/first invalid field.
- Status, payment result, premium entitlement, and inventory are not communicated by color alone.
- Route/content language follows the selected locale; Spanish is initial when no preference is stored.
- Reduced motion is a functional equivalent, not a missing feature.
- The site has no dead-end screens: every pending/error state has a next action.
- Mobile checkout and account navigation remain usable at 360 px.
