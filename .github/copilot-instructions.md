# Copilot Instructions for @arafays/react-hubspot-form

## Project Overview

This is a modern React library for embedding HubSpot forms with full TypeScript support, Next.js compatibility, and zero runtime dependencies. The library provides three main architectural patterns: a base React hook (`useHubSpotForm`), standard React components (`HubSpotForm`), and Next.js-specific components with SSR/RSC support.

## Core Architecture Patterns

### Multi-Build System
- **ESM build**: `tsconfig.esm.json` → `dist/esm/` (ES2020 modules)
- **CommonJS build**: `tsconfig.cjs.json` → `dist/cjs/` (CommonJS modules)
- **Type definitions**: `tsconfig.types.json` → `dist/types/` (declaration files only)
- **Base config**: `tsconfig.json` (shared compiler options, noEmit for dev/testing)

### Component Hierarchy
```
useHubSpotForm (hook)
├─ HubSpotForm (standard React component)
├─ HubSpotFormNextJS (client-side Next.js with SSR handling)
└─ HubSpotFormServer (server-safe RSC component)
```

### Script Loading Strategy
The `utils/script-loader.ts` implements a singleton pattern for HubSpot script loading:
- Single global promise prevents duplicate script loading
- State tracking (`isScriptLoaded`) for immediate resolution
- Timeout-based waiting with 100ms polling intervals
- Error recovery allows retry after failures

## Development Workflow

### Essential Commands
```bash
# Development
npm run dev              # Watch mode ESM build
npm run build           # Full multi-target build (esm + cjs + types)
npm run typecheck       # TypeScript validation without emit

# Code Quality (Biome-based)
npm run check           # Lint + format check
npm run check:fix       # Auto-fix lint and format issues
npm run lint:fix        # Lint fixes only

# Testing
npm run test:coverage   # Jest with coverage (80% threshold)
npm run test:watch      # Watch mode testing
```

### Biome Configuration Specifics
- **Import organization**: Automatic with `organizeImports: true`
- **Type imports**: Enforced via `useImportType: "error"` and `useExportType: "error"`
- **Style**: Single quotes, semicolons, ES5 trailing commas, 100-char line width
- **Disabled rules**: `noForEach` complexity rule is off

## Component Implementation Patterns

### forwardRef Pattern
All components use `forwardRef` with combined ref handling:
```tsx
const combinedRef = (node: HTMLDivElement | null) => {
  (formRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
  if (typeof ref === 'function') ref(node);
  else if (ref) ref.current = node;
};
```

### State Management Pattern
Components use consolidated state objects rather than individual useState calls:
```tsx
const [state, setState] = useState({
  isLoading: true,
  isLoaded: false,
  hasError: false,
  error: undefined as Error | undefined,
});
```

### Memoization Strategy
- `useMemo` with `JSON.stringify` for options/callbacks to prevent unnecessary re-renders
- All callbacks are memoized in the hook with stable references

### Next.js SSR/RSC Patterns
- **HubSpotFormServer**: No client-side logic, server-safe with fallback content
- **HubSpotFormNextJS**: `'use client'` directive with `isClient` state for hydration safety
- **Script preloading**: Optional `<link rel="preload">` for performance optimization

## Testing Architecture

### Test Setup (`src/test-setup.ts`)
- **Global mocks**: `window.hbspt`, DOM APIs (IntersectionObserver, ResizeObserver, etc.)
- **Console suppression**: Filters React development warnings and testing noise
- **Enhanced timeouts**: 10-second timeout for async operations
- **DOM cleanup**: Automatic reset between tests

### Test Patterns
- **Integration tests**: Full component rendering with mock HubSpot API
- **Hook testing**: Direct testing of `useHubSpotForm` logic
- **Next.js specific**: SSR/hydration behavior validation
- **Coverage thresholds**: 80% across all metrics (branches, functions, lines, statements)

## Type System Organization

### Export Strategy
- `src/types/index.ts` uses `export type *` pattern for all type re-exports
- Separate files: `hubspot.ts` (HubSpot API types), `component.ts` (React component types)
- No runtime exports from type files (type-only imports/exports)

### Package Exports Structure
```json
{
  ".": { "import": "./dist/esm/index.js", "require": "./dist/cjs/index.js" },
  "./nextjs": { "import": "./dist/esm/nextjs.js", "require": "./dist/cjs/nextjs.js" }
}
```

## Performance & Bundle Considerations

- **Tree-shaking**: `"sideEffects": false` in package.json
- **Zero dependencies**: Only React peer dependencies
- **Script deduplication**: Global script loading state prevents multiple requests
- **Lazy loading**: Forms only load when components mount
- **Next.js optimizations**: Optional preloading and priority loading

## Common Implementation Tasks

### Adding New Form Options
1. Update `HubSpotFormOptions` in `src/types/hubspot.ts`
2. Ensure options are passed through in `useHubSpotForm.ts`
3. Add integration test covering the new option

### Extending Callback Support
1. Add callback type to `HubSpotCallbacks` in `src/types/hubspot.ts`
2. Update `useHubSpotForm` to handle the new callback
3. Update all component interfaces to include the callback prop

### Next.js Component Modifications
- **Server components**: Only modify fallback/styling, no client logic
- **Client components**: Ensure proper `'use client'` directive and SSR safety
- **Script loading**: Consider preload implications for performance

When working on this codebase, prioritize type safety, maintain the multi-build compatibility, and ensure all changes work across both standard React and Next.js environments.

### Important
- use `rg` instead of `grep` for searching through the codebase