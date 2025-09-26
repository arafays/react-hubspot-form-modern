# @arafays/react-hubspot-form

A modern React component for embedding HubSpot forms with full TypeScript support and Next.js compatibility.

## Features

- ✅ **Modern React Support**: Compatible with React 16.8+ and React 18+
- ✅ **TypeScript First**: Full TypeScript support with comprehensive type definitions
- ✅ **Next.js Optimized**: Dedicated components for SSR, SSG, and React Server Components
- ✅ **Zero Dependencies**: No runtime dependencies except React peer dependencies
- ✅ **Modern Build**: ESM and CommonJS builds with proper tree-shaking support
- ✅ **Biome Formatted**: Uses Biome for consistent code formatting and linting
- ✅ **Comprehensive Testing**: Full test coverage with Jest and React Testing Library

## Installation

```bash
npm install @arafays/react-hubspot-form
```

```bash
yarn add @arafays/react-hubspot-form
```

```bash
pnpm add @arafays/react-hubspot-form
```

## Basic Usage

### Standard React Application

```tsx
import { HubSpotForm } from '@arafays/react-hubspot-form';

function ContactPage() {
  return (
    <div>
      <h1>Contact Us</h1>
      <HubSpotForm
        portalId="your-portal-id"
        formId="your-form-id"
        onFormSubmitted={(data) => {
          console.log('Form submitted:', data);
          // Track form submission with your analytics
        }}
        loading={<div>Loading contact form...</div>}
        className="my-hubspot-form"
      />
    </div>
  );
}
```

### With Custom Options

```tsx
import { HubSpotForm } from '@arafays/react-hubspot-form';

function NewsletterSignup() {
  return (
    <HubSpotForm
      portalId="your-portal-id"
      formId="your-form-id"
      region="na1" // Required for newer HubSpot accounts
      options={{
        redirectUrl: 'https://example.com/thank-you',
        inlineMessage: 'Thanks for subscribing!',
        cssClass: 'newsletter-form',
        locale: 'en'
      }}
      onFormReady={(form) => {
        console.log('Form is ready:', form);
      }}
      onFormSubmitted={(data) => {
        // Track with your analytics platform
        analytics.track('Newsletter Signup', {
          email: data.values.email,
          source: 'website'
        });
      }}
    />
  );
}
```

## Next.js Usage

### App Directory (React Server Components)

For Next.js 13+ with the new app directory, use the server-safe component:

```tsx
// app/contact/page.tsx
import { HubSpotFormServer } from '@arafays/react-hubspot-form/nextjs';

export default function ContactPage() {
  return (
    <main>
      <h1>Contact Us</h1>
      <p>Fill out the form below and we'll get back to you soon.</p>
      
      {/* This component is server-safe and SEO-friendly */}
      <HubSpotFormServer
        portalId="your-portal-id"
        formId="your-form-id"
        region="na1"
        preloadScript={true}
        fallback={
          <div className="bg-gray-100 p-8 rounded-lg text-center">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-300 rounded w-3/4 mx-auto mb-4"></div>
              <div className="h-4 bg-gray-300 rounded w-1/2 mx-auto mb-4"></div>
              <div className="h-10 bg-gray-300 rounded w-32 mx-auto"></div>
            </div>
          </div>
        }
      />
    </main>
  );
}
```

### Client Components

For interactive forms with callbacks, use the client-optimized component:

```tsx
// components/ContactForm.tsx
'use client';

import { HubSpotFormNextJS } from '@arafays/react-hubspot-form/nextjs';
import { useRouter } from 'next/navigation';

export default function ContactForm() {
  const router = useRouter();

  return (
    <HubSpotFormNextJS
      portalId="your-portal-id"
      formId="your-form-id"
      region="na1"
      preloadScript={true}
      priority={true}
      onFormSubmitted={(data) => {
        // Track submission
        console.log('Form submitted:', data);

        // Redirect to thank you page
        router.push('/thank-you');
      }}
      onFormReady={() => {
        console.log('Form loaded successfully');
      }}
    />
  );
}
```

### Pages Directory (Traditional Next.js)

```tsx
// pages/contact.tsx
import { HubSpotFormNextJS } from '@arafays/react-hubspot-form/nextjs';

export default function ContactPage() {
  return (
    <div>
      <h1>Contact Us</h1>
      <HubSpotFormNextJS
        portalId="your-portal-id"
        formId="your-form-id"
        onFormSubmitted={(data) => {
          // Handle form submission
          console.log('Form submitted:', data);
        }}
      />
    </div>
  );
}
```

## Using the Hook

For advanced use cases, you can use the underlying hook:

```tsx
import { useHubSpotForm } from '@arafays/react-hubspot-form';

function CustomFormComponent() {
  const { formRef, isLoading, isLoaded, hasError, error, reload } = useHubSpotForm({
    portalId: 'your-portal-id',
    formId: 'your-form-id',
    region: 'na1',
    options: {
      cssClass: 'custom-form'
    },
    callbacks: {
      onFormSubmitted: (data) => {
        console.log('Form submitted:', data);
      }
    }
  });

  if (hasError) {
    return (
      <div className="error-container">
        <p>Failed to load form: {error?.message}</p>
        <button onClick={reload}>Try Again</button>
      </div>
    );
  }

  return (
    <div>
      {isLoading && <div>Loading form...</div>}
      <div ref={formRef} className="hubspot-form-container" />
      {isLoaded && (
        <p className="form-footer">
          Powered by HubSpot
        </p>
      )}
    </div>
  );
}
```

## API Reference

### HubSpotForm Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `portalId` | `string` | ✅ | Your HubSpot Portal ID |
| `formId` | `string` | ✅ | Your HubSpot Form ID |
| `region` | `string` | ❌ | HubSpot data region (required for newer accounts) |
| `loading` | `ReactNode` | ❌ | Custom loading component |
| `error` | `ReactNode` | ❌ | Custom error component |
| `className` | `string` | ❌ | CSS class for the form container |
| `style` | `CSSProperties` | ❌ | Inline styles for the form container |
| `options` | `HubSpotFormOptions` | ❌ | Additional HubSpot form options |
| `loadingTimeout` | `number` | ❌ | Loading timeout in milliseconds (default: 10000) |

### HubSpot Form Options

All standard HubSpot form options are supported:

| Option | Type | Description |
|--------|------|-------------|
| `region` | `string` | Data region for HubSpot account (required for newer accounts) |
| `redirectUrl` | `string` | Redirect URL after form submission |
| `inlineMessage` | `string` | Message to show after successful submission |
| `cssClass` | `string` | CSS class to apply to the form |
| `submitButtonClass` | `string` | CSS class for the submit button |
| `errorClass` | `string` | CSS class for error messages |
| `groupErrors` | `boolean` | Whether to group validation errors |
| `locale` | `string` | Form language locale |
| `createNewCompany` | `boolean` | Create new company for new contacts |

### Event Callbacks

| Callback | Type | Description |
|----------|------|-------------|
| `onBeforeFormInit` | `(ctx) => void` | Called before form initialization |
| `onFormReady` | `(form, ctx) => void` | Called when form is ready |
| `onFormSubmit` | `(form, ctx) => void` | Called when form is submitted |
| `onFormSubmitted` | `(data, ctx) => void` | Called after successful submission |
| `onBeforeValidation` | `(form, ctx) => void` | Called before form validation |
| `onValidationMessage` | `(data, ctx) => void` | Called when validation fails |
| `onFormDefinitionFetchError` | `(error, ctx) => void` | Called when form fails to load |
| `onFormSubmitError` | `(error, ctx) => void` | Called when submission fails |

## Advanced Examples

### Form with Validation Handling

```tsx
import { HubSpotForm } from '@arafays/react-hubspot-form';
import { useState } from 'react';

function AdvancedForm() {
  const [validationErrors, setValidationErrors] = useState([]);

  return (
    <HubSpotForm
      portalId="your-portal-id"
      formId="your-form-id"
      onValidationMessage={(data) => {
        setValidationErrors(data.errors);
      }}
      onFormSubmitted={() => {
        setValidationErrors([]);
      }}
      options={{
        groupErrors: true,
        errorClass: 'custom-error-class'
      }}
    />
  );
}
```

### Multiple Forms on Same Page

```tsx
import { HubSpotForm } from '@arafays/react-hubspot-form';

function MultipleFormsPage() {
  return (
    <div>
      <section>
        <h2>Newsletter Signup</h2>
        <HubSpotForm
          portalId="your-portal-id"
          formId="newsletter-form-id"
          className="newsletter-form"
        />
      </section>

      <section>
        <h2>Contact Form</h2>
        <HubSpotForm
          portalId="your-portal-id"
          formId="contact-form-id"
          className="contact-form"
        />
      </section>
    </div>
  );
}
```

### Integration with State Management

```tsx
import { HubSpotForm } from '@arafays/react-hubspot-form';
import { useDispatch } from 'react-redux';
import { trackFormSubmission } from './store/analytics';

function TrackedForm() {
  const dispatch = useDispatch();

  return (
    <HubSpotForm
      portalId="your-portal-id"
      formId="your-form-id"
      onFormSubmitted={(data) => {
        dispatch(trackFormSubmission({
          formId: data.formId,
          submittedAt: data.submittedAt,
          values: data.values
        }));
      }}
    />
  );
}
```

## Migration from react-hubspot-form

If you're migrating from the original `react-hubspot-form` package:

1. Update your imports:
```tsx
// Before
import HubspotForm from 'react-hubspot-form';

// After
import { HubSpotForm } from '@arafays/react-hubspot-form';
```

2. Update prop names (component name casing):
```tsx
// Before
<HubspotForm
  portalId="123"
  formId="abc"
  onSubmit={() => {}}
  onReady={() => {}}
  loading={<div>Loading...</div>}
/>

// After
<HubSpotForm
  portalId="123"
  formId="abc"
  onFormSubmitted={() => {}}
  onFormReady={() => {}}
  loading={<div>Loading...</div>}
/>
```

## Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

## License

MIT © [arafays](https://github.com/arafays)

## Support

If you have questions or need help:

- 📖 Check the [documentation](https://github.com/arafays/react-hubspot-form-modern#readme)
- 🐛 Report bugs in [GitHub Issues](https://github.com/arafays/react-hubspot-form-modern/issues)
- 💬 Join the discussion in [GitHub Discussions](https://github.com/arafays/react-hubspot-form-modern/discussions)

---

Built with ❤️ by [arafays](https://github.com/arafays)