import type React from 'react';
import type { HubSpotFormProps } from '../types';

interface HubSpotFormServerProps
  extends Omit<HubSpotFormProps, 'loading' | 'error' | keyof import('../types').HubSpotCallbacks>,
    React.HTMLAttributes<HTMLDivElement> {
  /**
   * Fallback content to show before hydration
   */
  fallback?: React.ReactNode;
  /**
   * Whether to preload the HubSpot script
   */
  preloadScript?: boolean;
}

const DefaultFallback: React.FC<{ portalId: string; formId: string }> = ({ portalId: _portalId, formId }) => (
  <div
    style={{
      padding: '40px 20px',
      textAlign: 'center',
      border: '2px dashed #e1e5e9',
      borderRadius: '8px',
      backgroundColor: '#f8f9fa',
      color: '#6c757d',
    }}
  >
    <div style={{ marginBottom: '16px' }}>📝</div>
    <div>HubSpot Form Loading...</div>
    <div style={{ fontSize: '12px', marginTop: '8px', opacity: 0.7 }}>Form ID: {formId}</div>
  </div>
);

/**
 * HubSpotFormServer - A server-safe React component for HubSpot forms
 *
 * This component can be safely rendered on the server and provides a fallback
 * until the client-side hydration occurs. Perfect for React Server Components
 * in Next.js 13+ app directory.
 *
 * @example
 * ```tsx
 * // In a React Server Component
 * import { HubSpotFormServer } from '@arafays/react-hubspot-form/nextjs';
 *
 * export default function ContactPage() {
 *   return (
 *     <main>
 *       <h1>Contact Us</h1>
 *       <HubSpotFormServer
 *         portalId="12345"
 *         formId="abcdef"
 *         preloadScript={true}
 *         fallback={<div>Custom loading state...</div>}
 *       />
 *     </main>
 *   );
 * }
 * ```
 */
export const HubSpotFormServer: React.FC<HubSpotFormServerProps> = ({
  portalId,
  formId,
  fallback,
  preloadScript = false,
  className,
  style,
  ...rest
}) => {
  const containerStyle: React.CSSProperties = {
    minHeight: '200px',
    ...style,
  };

  return (
    <>
      {preloadScript && (
        <link rel="preload" as="script" href="https://js.hsforms.net/forms/embed/v2.js" />
      )}
      <div
        className={className}
        style={containerStyle}
        data-hubspot-form={`${portalId}-${formId}`}
        data-server="true"
        suppressHydrationWarning
        {...rest}
      >
        {fallback || <DefaultFallback portalId={portalId} formId={formId} />}
      </div>
    </>
  );
};

HubSpotFormServer.displayName = 'HubSpotFormServer';
