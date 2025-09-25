// Next.js specific exports
export { HubSpotFormNextJS } from './nextjs/HubSpotFormNextJS';
export { HubSpotFormServer } from './nextjs/HubSpotFormServer';

// Re-export main components and hooks for convenience
export { HubSpotForm, useHubSpotForm } from './index';

// Re-export types
export type * from './types';

// Default export - Next.js optimized component
export { HubSpotFormNextJS as default } from './nextjs/HubSpotFormNextJS';
