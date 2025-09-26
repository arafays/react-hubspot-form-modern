# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

A modern React library for embedding HubSpot forms with full TypeScript support and Next.js compatibility. The library provides multiple export paths optimized for different use cases:

- Standard React components (`@arafays/react-hubspot-form`)
- Next.js optimized components (`@arafays/react-hubspot-form/nextjs`)

## Development Commands

### Building

```bash
# Full build (ESM + CJS + types)
npm run build

# Individual builds
npm run build:esm    # ES modules
npm run build:cjs    # CommonJS
npm run build:types  # TypeScript declarations

# Development build with watch mode
npm run dev
```

### Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test:watch

# Run tests with coverage report
npm test:coverage

# Single test file
npm test -- HubSpotForm.test.tsx
```

### Code Quality

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format

# Check formatting + linting
npm run check

# Fix all issues
npm run check:fix

# Type checking
npm run typecheck
```

### Publishing

```bash
# Pre-publish validation (runs automatically on prepublishOnly)
npm run prepublishOnly
```

## Project Architecture

### Core Components Structure

- **`src/components/HubSpotForm.tsx`** - Main React component with loading states and error handling
- **`src/hooks/useHubSpotForm.ts`** - Core hook handling HubSpot script loading and form creation
- **`src/utils/script-loader.ts`** - Script loading utilities with deduplication and caching

### Next.js Integration

- **`src/nextjs/HubSpotFormNextJS.tsx`** - Client-side optimized component for Next.js
- **`src/nextjs/HubSpotFormServer.tsx`** - Server-safe component for React Server Components

### Export Strategy

The library uses dual exports with separate entry points:

- Main entry: `src/index.ts` → standard React components
- Next.js entry: `src/nextjs.ts` → Next.js optimized components

### Build Configuration

- **Triple build target**: ESM (`tsconfig.esm.json`), CJS (`tsconfig.cjs.json`), and types (`tsconfig.types.json`)
- **Biome** for formatting and linting with 100-character line width
- **Jest** with jsdom for testing React components

### TypeScript Architecture

- **Strict types** with comprehensive HubSpot API definitions in `src/types/hubspot.ts`
- **Component types** in `src/types/component.ts` with proper callback interfaces
- **Hook return types** with loading states and error handling

### Key Patterns

#### Script Loading Pattern

The library implements a sophisticated script loading mechanism:

- Deduplicates multiple script load attempts
- Caches loading promises to prevent race conditions
- Provides timeout handling and error recovery
- Server-side rendering safe

#### Component Composition

Components use forwardRef pattern with proper ref combining:

```typescript
const combinedRef = (node: HTMLDivElement | null) => {
  // Updates internal ref
  // Forwards to external ref (function or object)
}
```

#### State Management

Uses reducer-like state updates for loading/error states:

```typescript
setState((prev) => ({
  ...prev,
  isLoading: true,
  hasError: false,
  error: undefined
}));
```

## Testing Strategy

### Component Testing

- Uses React Testing Library with jsdom
- Mocks `script-loader` utilities
- Tests loading states, error handling, and prop forwarding
- Validates data attributes and DOM structure

### Coverage Requirements

- 80% threshold for branches, functions, lines, and statements
- Excludes test files, setup files, and type definitions

## Development Notes

### Script Loading Edge Cases

The script loader handles several edge cases:

- Multiple components on same page (deduplication)
- Script already exists in DOM
- Loading timeouts and retries
- Server-side rendering compatibility

### Next.js Considerations

- `HubSpotFormServer` is server-safe with `suppressHydrationWarning`
- `HubSpotFormNextJS` includes script preloading and priority options
- Both components handle the SSR/client hydration boundary

### Type Safety

The library provides comprehensive TypeScript definitions for:

- HubSpot form options and callbacks
- Component props with proper optionality
- Hook return types with discriminated unions for states
