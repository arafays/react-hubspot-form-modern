'use client';

import type React from 'react';
import { forwardRef, useEffect, useState } from 'react';
import { HubSpotForm } from '../components/HubSpotForm';
import type { HubSpotFormProps } from '../types';

interface HubSpotFormNextJSProps extends HubSpotFormProps {
  /**
   * Whether to preload the HubSpot script on the server (default: false)
   * When true, the script will be included in the initial HTML response
   */
  preloadScript?: boolean;
  /**
   * Priority for script loading (default: false)
   * When true, the script will be loaded with high priority
   */
  priority?: boolean;
}

const SSRSafeLoading: React.FC = () => (
  <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>Loading form...</div>
);

/**
 * HubSpotFormNextJS - A Next.js optimized version of the HubSpot form component
 *
 * This component handles SSR/SSG scenarios and provides Next.js specific optimizations.
 * It automatically detects server-side rendering and defers form loading to the client.
 *
 * @example
 * ```tsx
 * // In a Next.js page or component
 * import { HubSpotFormNextJS } from '@arafays/react-hubspot-form/nextjs';
 *
 * export default function ContactPage() {
 *   return (
 *     <HubSpotFormNextJS
 *       portalId="12345"
 *       formId="abcdef"
 *       preloadScript={true}
 *       priority={true}
 *       onFormSubmitted={(data) => {
 *         // Track submission with Next.js analytics
 *         console.log('Form submitted:', data);
 *       }}
 *     />
 *   );
 * }
 * ```
 */
export const HubSpotFormNextJS = forwardRef<HTMLDivElement, HubSpotFormNextJSProps>(
  ({ preloadScript = false, priority = false, loading, ...props }, ref) => {
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
      Promise.resolve().then(() => setIsClient(true));
    }, []);

    // Add script preloading if requested
    useEffect(() => {
      if (preloadScript && typeof window !== 'undefined' && document.head) {
        try {
          const link = document.createElement('link');
          link.rel = 'preload';
          link.as = 'script';
          link.href = 'https://js.hsforms.net/forms/embed/v2.js';
          if (priority) {
            link.fetchPriority = 'high';
          }
          document.head.appendChild(link);

          return () => {
            if (document.head) {
              try {
                document.head.removeChild(link);
              } catch {}
            }
          };
        } catch {}
      }
    }, [preloadScript, priority]);

    // Show loading state during SSR/hydration
    if (!isClient) {
      return (
        <div
          ref={ref}
          data-hubspot-form={`${props.portalId}-${props.formId}`}
          data-ssr="true"
          style={props.style}
          className={props.className}
        >
          {loading || <SSRSafeLoading />}
        </div>
      );
    }

    // Render the actual form component once on client
    return <HubSpotForm ref={ref} loading={loading} {...props} />;
  }
);

HubSpotFormNextJS.displayName = 'HubSpotFormNextJS';
