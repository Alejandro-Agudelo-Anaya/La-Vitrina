# Vitrina Copilot Instructions

- Treat `docs/plans/implementation-plan.md`, `docs/plans/ui-plan.md`, and `docs/plans/ux-plan.md` as the source of truth for scope and architecture.
- Keep code, paths, comments, tests, commits, and documentation in English. Spanish appears only in localization content and assessment source material.
- Follow feature-based organization plus a service layer. Do not create feature-to-feature database or component imports that bypass public service interfaces.
- Use TDD: create a narrow failing test, implement the smallest passing change, then run focused validation immediately.
- Use Next.js App Router, TypeScript, Tailwind, Zod, Drizzle, and Amplify Gen 3 managed PostgreSQL/Better Auth.
- Do not use Drizzle with DynamoDB. Do not call Placetopay or handle secrets from Client Components.
- Never commit credentials, `.env` values, `tranKey`, nonces, real card data, CVV, unredacted request payloads, or the ignored local Amplify access guide.
- Do not claim a cloud feature or test passed until actual command/evidence exists.
- Load `vitrina-engineering`, `vitrina-ui`, or `vitrina-ux` for their respective work surfaces.
- Use semantic commits and preserve unrelated/user changes.
