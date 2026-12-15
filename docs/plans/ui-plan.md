# Vitrina UI Plan

## Design Reference and Point of View

Reference principles come from the premium editorial/product language of On, Rapha, and strong athletic-campaign stores: large inspectable product photography, high-contrast campaign moments, disciplined retail navigation, and selective membership storytelling. The implementation will not copy any reference's layout, assets, wordmark, wording, or color system.

The visual direction is **technical editorial commerce**: a bright product showcase that feels fast and precise, with a dark mode that feels like a training command center rather than a recolored default. The first screen must be a usable storefront and product signal, not a generic marketing landing page.

## Brand Identity

Working brand: **Vitrina Sport**.

Positioning: premium, inclusive sporting goods with a curated front-row view of performance products and limited releases.

Brand promise: “Every move, in view.”

Personality: precise, energetic, informed, warm, and confident. Avoid military aggression, fake scarcity, neon overload, and generic “AI shop” aesthetics.

## Logo System

Create an original logo without SVG:

- Primary mark: an abstract track/aperture shape built as a high-resolution transparent PNG and WebP set, with a compact 32 px favicon variant.
- Wordmark: custom CSS typography with a carefully spaced `VITRINA` treatment; do not imitate a known sports logo.
- Usage: horizontal lockup in the header, mark-only for mobile/favicon, full lockup for educational and social surfaces.
- Constraints: preserve legibility at 24 px, provide monochrome light/dark versions, and document minimum size/clear space.
- Never trace, transform, or embed a third-party sports logo.

## Color Direction

Define CSS variables and Tailwind semantic tokens rather than scattering color literals.

### Light Palette

- Canvas: warm chalk `#F4F1E8`
- Surface: white `#FFFFFF`
- Ink: near-black `#111315`
- Muted ink: `#656B70`
- Primary signal: electric citron `#D7FF3F`
- Action orange: `#FF5A36`
- Information blue: `#2A73FF`
- Success: `#16845B`
- Warning: `#C77700`
- Error: `#C7372F`

### Dark Palette

- Canvas: charcoal `#0D0F10`
- Surface: `#171A1C`
- Raised: `#222628`
- Text: `#F4F1E8`
- Muted text: `#A7ACAF`
- Primary signal: electric citron `#D7FF3F`
- Warm accent: coral `#FF765A`
- Cool accent: glacier blue `#75D7FF`

Use all colors with semantic roles and verify WCAG contrast. The UI must never read as only black, only cream, or a single-hue theme.

## Typography

- Display: `Space Grotesk` or another expressive locally hosted geometric sans for campaign headings.
- Body/UI: `Manrope` with tabular-number variants for prices, ETA, and tracking.
- Editorial accent: a restrained italic or condensed display cut only where it improves a campaign/story panel.
- No viewport-scaled font sizes, negative letter spacing, or body text below an accessible minimum.
- Use `next/font` or bundled font files so the deployed app does not depend on runtime font requests.

## Icon System

Use `@phosphor-icons/react` with a consistent duotone/regular stroke strategy for commerce, account, tracking, payment, and utility controls. It provides the visual flexibility needed for a sports storefront without drawing ad hoc icons.

Create separate sports-category pictograms only as original raster assets or CSS compositions. Do not imitate trademarked pictograms. Familiar icon buttons include visible tooltips; icon-only controls use accessible labels.

## Layout System

- Global max content width: `1440px`, with full-bleed campaign/product scenes and constrained information zones.
- Header: restrained, stable-height retail navigation; search, locale, theme, account, and cart as compact icon controls with text labels where clarity requires them.
- Catalog: dense, scanning-friendly grid with consistent image ratios and variant controls that cannot resize the card layout.
- Product detail: inspectable media first, decision panel second, sticky purchase controls only on larger screens.
- Account: operational layout with sidebar, order timeline, wallet, membership, and simulation controls.
- Learning: left navigation, central explorable content, right concept/section rail on wide screens.
- Avoid nested cards. Use full-width bands for sections; use cards only for repeatable products, orders, and genuinely framed modules.
- Border radii: 0-8 px except pills that represent actual compact status/filter chips.

## Component System

Design primitives:

- Tokens: spacing, border, text, surface, state, motion duration/easing, shadows, media ratios.
- Button: primary, secondary, quiet, icon, destructive, loading, disabled.
- Product card: media state, membership badge, price, variant swatches, add-to-cart, unavailable state.
- Variant selector: size, color, quantity, and availability.
- Price: full amount, discount, membership amount, currency semantics.
- Status badge: neutral/informational/pending/success/error, never color-only.
- Cart drawer and mini-cart: stable action bar, inventory warnings, checkout CTA.
- Form controls: visible label, help text, inline error, validation state, autocomplete semantics.
- Order timeline: horizontal/vertical responsive tracking with event details and ETA confidence.
- Membership pass: live entitlement state, renewal date, benefit list, and transparent action.
- Time control: segmented x1/x2 mode, numeric jump, preview/confirm state, progress/event feed.
- Explanation modules: searchable concept blocks, code snippets, diagrams, and copyable references.

## Motion Language

Motion must clarify cause and effect and reinforce physical speed.

- Page entrance: 2-3 meaningful staged reveals, 350-650 ms, disabled under `prefers-reduced-motion`.
- Product imagery: subtle parallax/zoom only when the product remains inspectable and motion is not required for meaning.
- Cart: spring-like drawer/quantity feedback with stable dimensions.
- Payment: explicit transition through review, redirect, verification, and confirmed result.
- Tracking: an animated route marker only when it represents current persisted state; do not fake live movement.
- Time machine: count-up/cursor motion synchronized to committed simulation events.
- No decorative orbs, infinite noise, layout-shifting skeleton swaps, or autoplay that cannot be paused.

Use Framer Motion or Motion for React only where component-level orchestration is valuable; CSS handles simple hover/focus states.

## Imagery

- First viewport uses real, inspectable sports product or athlete/product imagery, not blurred atmospherics.
- Product images: neutral studio set, detail close-up, in-use scene, and alt text based on the actual item.
- Campaign images: full-bleed and framed by product use, not split hero cards.
- Use original/generated raster media or explicitly licensed assets; keep source/licensing metadata in `public/` documentation.
- Avoid inaccessible text over low-contrast areas; use scrims or image composition rather than permanent dark filters.

## Responsive Behavior

- Desktop: immersive full-width campaign, dense catalog controls, sticky purchase context.
- Tablet: preserve media prominence, simplify navigation, avoid cramped three-column checkout.
- Mobile: first-screen product signal, thumb-reachable cart/account actions, bottom-safe purchase controls, no hover dependency.
- Test 360 px, 390 px, 768 px, 1024 px, 1440 px, and wide desktop.
- Dynamic text must wrap or size to container; never overlap media, nav, status labels, or adjacent content.

## Accessibility

- Keyboard-complete navigation, menus, drawers, modal focus traps, and simulation controls.
- Every image and diagram has a useful alternative; decorative images use empty alt text.
- Color is never the only status signal; use text and icons.
- Reduced-motion styles preserve all workflows without animation.
- Focus rings use the signal/accent palette and retain contrast in both themes.
- Add axe and Playwright keyboard assertions to CI.

## Acceptance Criteria

- The brand is recognizable at header, favicon, checkout, learning, and diagram surfaces.
- Product discovery is usable before any marketing copy is read.
- Desktop and mobile screenshots show no overlap, blank media, or incoherent text wrapping.
- Light/dark and Spanish/English preserve hierarchy and layout.
- Motion has a stated purpose and a reduced-motion counterpart.
- All icons are from Phosphor or deliberate original category marks.
- The logo contains no SVG source.
