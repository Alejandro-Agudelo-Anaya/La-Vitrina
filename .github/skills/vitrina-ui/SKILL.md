---
name: vitrina-ui
description: 'Design and implement Vitrina visual UI, premium sports-commerce components, brand assets, responsive layouts, Tailwind design tokens, themes, motion, Phosphor icons, raster logo work, and Playwright visual validation.'
argument-hint: 'Describe the UI surface or visual problem to design and implement'
user-invocable: true
---

# Vitrina UI

## Use This Skill

Use for brand, storefront, product UI, theme, animation, visual hierarchy, iconography, responsive layouts, screenshot review, and component styling.

Read [the UI plan](../../../docs/plans/ui-plan.md), [the UX plan](../../../docs/plans/ux-plan.md), and neighboring components before designing a screen.

## Visual North Star

Create technical editorial sports commerce: premium but usable, energetic but disciplined, immersive but product-inspectable. The first viewport must show the actual product/category experience, not a generic explanatory landing page.

Use On/Rapha-level principles of editorial pacing, product-led imagery, hierarchy, and membership storytelling as inspiration only. Never copy assets, layout signatures, wording, trademarks, colors, or logos.

## Brand Constraints

- Brand: Vitrina Sport.
- Promise: `Every move, in view.`
- Personality: precise, energetic, informed, confident, warm.
- Logo must be original raster/WebP/PNG artwork. Do not add SVG logo source.
- Use a varied palette: chalk, ink, electric citron, action coral/orange, and cool blue, with semantic token roles.
- Display typography must be expressive and locally hosted; body/UI typography must remain highly readable.

## Component Rules

1. Start with the user's task and content density. Product, cart, account, checkout, and learning surfaces are operational, so favor scanability over marketing cards.
2. Use semantic HTML and shared primitives before styling one-off elements.
3. Keep cards for repeated product/order items or genuinely framed modules. Do not nest cards or turn every page section into a floating card.
4. Cards use an 8 px radius or less unless a native control pattern clearly requires more.
5. Familiar controls use icons; commands use icon + text when the action is ambiguous.
6. Use Phosphor icons consistently. Add accessible labels and tooltips to icon-only actions.
7. Product media areas use stable aspect ratios. Variant labels, sale labels, statuses, and prices must not resize the card.
8. Headings in dense panels are compact, never hero-scale.
9. Do not introduce purple-on-white defaults, gradients as the only brand device, orbs, bokeh, blurred product media, or placeholder hero illustrations.

## Motion Rules

- Add a 2-3 beat page reveal, one purposeful product/media interaction, and state-aware transition for cart/payment/tracking.
- Motion should communicate hierarchy, velocity, arrival, or state change.
- Keep typography and controls stable while content animates.
- Respect `prefers-reduced-motion` with complete non-animated behavior.
- Stop all motion that represents live state when the persisted data is not actually changing.
- Never autoplay inaccessible motion.

## Page-Specific Guidance

### Storefront

The first viewport must contain inspectable product/athlete imagery and a direct product category/action. Keep a hint of the next content band visible at common desktop and mobile heights.

### Catalog

Use a stable grid, visible active filters, useful empty states, and no layout jump when images load. Product cards expose image, name, category, price/member price, availability, and a compact primary action.

### Product Detail

Use a primary inspectable gallery, variant controls, stock/lead-time explanation, membership entitlement, size guidance, shipping/returns summary, and a clear purchase action. Sticky controls must not cover content.

### Cart and Checkout

Use an operational layout and persistent order summary. Avoid decorative composition. Show item identity, variant, price, quantity, stock warning, wallet credit, provider handoff, and pending/confirmed status.

### Account and Tracking

Use a sidebar plus dense timeline. Status must combine text, icon, and color. The time machine is a framed tool, with bounded segmented/jump controls and a preview/commit pattern.

### Explanation and Diagram

Use sticky navigation, searchable modules, tabbed examples, clear diagrams, and downloadable files. Visuals support the text; they do not replace it. Provide non-animated and text alternatives.

## Responsive and Accessibility Workflow

1. Build from 360 px upward, then verify 390, 768, 1024, 1440, and wide desktop.
2. Check every longest Spanish and English string.
3. Verify keyboard focus, visible labels, touch targets, semantic landmarks, and modal/drawer focus behavior.
4. Test dark/light and locale changes without remount bugs or content shift.
5. Run axe and Playwright screenshot checks.
6. Inspect screenshots for blank/failed images, overlap, clipping, horizontal overflow, and text collisions.
7. Run a canvas/visual-pixel sanity check for complex animation/3D surfaces when present.

## Assets

- Store brand and illustration assets in `public/brand/` and `public/illustrations/`.
- Store product assets under `public/products/` with documented source/license.
- Use optimized local raster formats, responsive sizing, and accurate alt text.
- Never reuse copyrighted product photos without an allowed source or explicit permission.

## Definition of Done

UI work is done only after screenshots pass at required breakpoints, light/dark and Spanish/English states render correctly, reduced motion is usable, keyboard paths work, contrast is acceptable, image assets load, and no element overlaps or shifts unexpectedly.
