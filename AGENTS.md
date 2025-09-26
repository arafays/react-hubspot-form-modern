# AGENTS.md - React HubSpot Form Library

## Commands
- **Build**: `npm run build` (ESM+CJS+types), `npm run dev` (watch)
- **Lint**: `npm run lint`, `npm run check:fix` (auto-fix)
- **Test**: `npm test`, `npm test:coverage`, `npm test:watch`
- **Single test**: `npm test -- src/components/HubSpotForm.test.tsx`
- **Typecheck**: `npm run typecheck`

## Code Style
- **Formatting**: Biome, 100-char width, 2-space indent, single quotes, semicolons, ES5 trailing commas
- **Imports**: Auto-organized, grouped (stdlib/third-party/local), sorted A-Z, type imports enforced
- **Naming**: camelCase vars/functions, PascalCase types/classes, UPPER_SNAKE_CASE constants, kebab-case files
- **Types**: Strict TS, avoid `any`, prefer `unknown` + narrowing, comprehensive HubSpot API types
- **Error Handling**: Typed Result/custom Error at boundaries, never swallow, log context, validate inputs early
- **Async**: No floating promises, await/return, try/catch awaited calls, timeouts/cancellation for I/O
- **Components**: forwardRef with combined ref handling, consolidated state objects, memoized callbacks

## Copilot Rules
See `.github/copilot-instructions.md` for detailed architecture patterns, component implementation guidelines, and Next.js SSR/RSC patterns.