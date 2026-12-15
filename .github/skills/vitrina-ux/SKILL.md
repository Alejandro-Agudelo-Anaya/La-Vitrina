---
name: vitrina-ux
description: 'Design, implement, and validate Vitrina user journeys for sports commerce, guest checkout, username registration, membership, delivery tracking, time simulation, Placetopay interactions, explanation search, accessibility, trust, and recovery states.'
argument-hint: 'Describe the user journey or interaction problem to solve'
user-invocable: true
---

# Vitrina UX

## Use This Skill

Use for flow design, copy, state models, task completion, forms, checkout, account, membership, tracking, simulation, recovery, localization, and learning-site interaction.

Read [the UX plan](../../../docs/plans/ux-plan.md), [the UI plan](../../../docs/plans/ui-plan.md), and the implementation contract before changing behavior.

## UX Principles

1. Make complex payment and fulfillment state understandable without exposing dangerous implementation detail.
2. Optimize for trust: preserve user input, explain transitions, avoid false success, and provide a next action.
3. Distinguish shopper tasks from evaluator/developer tasks.
4. Never force account creation before a guest can begin checkout.
5. Enforce premium access, stock, totals, and identity server-side; UX is not an authorization boundary.
6. Use plain-language actions and companion technical terms only in the educational/lab area.
7. Treat pending and uncertain states as first-class workflows.
8. Use progressive disclosure: concise summary first, evidence/detail on demand.

## Purchase Flow

1. Discover/search a product.
2. Select a real, available variant.
3. Add to cart with clear quantity/availability feedback.
4. Review price, inventory, delivery, wallet, and membership conditions.
5. Collect minimum delivery/profile data.
6. Explain the payment handoff in one sentence.
7. Redirect/process and return to a verification state.
8. Verify server-side and show approved, pending, or rejected outcome with a concrete next action.

Do not show success based only on return URL, success query param, browser redirect, or unverified webhook.

## Registration and Login

- Two-step registration: delivery/profile first, username/password second.
- No email field. Explain it once in the documentation, not as a technical caveat in the shopper flow.
- Validate username availability and password strength without account enumeration elsewhere.
- Keep the user signed in after successful creation.
- Associate existing guest cart/order safely after auth.
- Store cédula/address separately and minimize visibility.
- Login errors do not reveal whether a username exists.

## Membership

- Show a tangible benefit and representative premium products.
- State price, cadence, renewal, cancellation, and consent before payment.
- After purchase, show entitlement only after server verification.
- Billing history distinguishes real provider attempts from local simulation.
- Do not use fake scarcity; communicate actual limited inventory.

## Tracking and Delivery

The tracker must answer:

- What is the current state?
- What event happened last?
- What happens next?
- When should I expect it?
- Did the estimate move, and why?
- Where did delayed/failed wallet credit go?

Persisted events are authoritative. Animation only represents their committed sequence.

## Time Machine

- Clearly label it as simulation.
- Show real time and simulated time together.
- `x1` means one simulated day per real minute; `x2` means two.
- Month/year jumps use preview, impact summary, and explicit confirm.
- Every generated event is auditable and can be reset for demo data.
- The interface must state that it advances Vitrina's data, not Placetopay's provider clock.

## Payment Language

Use customer language in normal flows:

- Secure checkout
- Direct card checkout demo
- Reserve payment / capture reservation / release reservation
- Save payment method
- Split payment
- Confirm later

Pair technical terms in the educational area, never force them into primary actions.

## Status and Recovery

Every `PENDING`, `FAILED`, timeout, stock change, auth error, inventory error, or delayed/failed delivery state must provide:

1. A plain-language explanation.
2. A safe next action.
3. What the system is doing in the background.
4. A support correlation reference when useful.
5. A guarantee that resubmission will not create an uncontrolled duplicate.

Do not disable back navigation without a reason. Preserve user input and the cart.

## Explanation and Search UX

- Use a sticky module sidebar and a mobile drawer.
- Search concept titles, summaries, tags, translations, and technical aliases.
- Provide short summary, deeper explanation, implementation trace, and evidence/diagram.
- Keep the seven assessment questions and four client scenarios directly discoverable.
- Link each diagram element to relevant learning content.
- Provide downloadable and text-accessible diagram alternatives.

## Research Questions

1. Can a first-time visitor add a valid variant and reach review quickly?
2. Can a user explain who handled payment data after the handoff?
3. Does pending clearly differ from approved?
4. Can a member find renewal and entitlement state?
5. Can a user locate the next delivery event and reason for ETA change?
6. Does a time jump show impact before committing?
7. Can an evaluator find a payment concept and the corresponding implementation?
8. Does Spanish default/English toggle preserve comprehension and layout?

## Test and Review Workflow

- Test tasks with keyboard, mobile touch, screen reader semantics, and slow/interrupted network simulations.
- Capture screenshots for normal, pending, rejected, timeout, empty, and unauthorized states.
- Use Playwright for complete journeys, not just visual smoke checks.
- Test localization with the longest Spanish labels and English terms.
- Run a content review for unsupported claims, technical jargon in shopper copy, and secrets in examples.

## Definition of Done

The flow is complete when a first-time user can finish the intended task without hidden assumptions, every error has a safe recovery path, state is accessible beyond color, the result is verified server-side, and automated task-level tests cover happy and failure paths.
