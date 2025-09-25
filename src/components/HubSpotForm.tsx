import type React from 'react';
import { forwardRef } from 'react';
import { useHubSpotForm } from '../hooks/useHubSpotForm';
import type { HubSpotFormProps } from '../types';

const DefaultLoading: React.FC = () => (
  <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>Loading form...</div>
);

const DefaultError: React.FC<{ error?: Error }> = ({ error }) => (
  <div
    style={{
      padding: '20px',
      textAlign: 'center',
      color: '#e74c3c',
      backgroundColor: '#fdf2f2',
      border: '1px solid #fecaca',
      borderRadius: '4px',
    }}
  >
    <p>Failed to load form</p>
    {error && <p style={{ fontSize: '14px', marginTop: '8px' }}>{error.message}</p>}
  </div>
);

/**
 * HubSpotForm - A modern React component for embedding HubSpot forms
 *
 * @example
 * ```tsx
 * <HubSpotForm
 *   portalId="12345"
 *   formId="abcdef"
 *   onFormSubmitted={(data) => console.log('Form submitted:', data)}
 *   loading={<div>Loading...</div>}
 * />
 * ```
 */
export const HubSpotForm = forwardRef<HTMLDivElement, HubSpotFormProps>(
  (
    {
      portalId,
      formId,
      loading,
      error,
      className,
      style,
      options = {},
      loadingTimeout = 10000,
      loadImmediately = true,
      onBeforeFormInit,
      onFormReady,
      onFormSubmit,
      onFormSubmitted,
      onBeforeValidation,
      onValidationMessage,
      onFormDefinitionFetchError,
      onFormSubmitError,
      ...rest
    },
    ref
  ) => {
    const callbacks = {
      onBeforeFormInit,
      onFormReady,
      onFormSubmit,
      onFormSubmitted,
      onBeforeValidation,
      onValidationMessage,
      onFormDefinitionFetchError,
      onFormSubmitError,
    };

    const {
      formRef,
      isLoading,
      isLoaded,
      hasError,
      error: formError,
    } = useHubSpotForm({
      portalId,
      formId,
      options,
      callbacks,
      loadingTimeout,
    });

    // Combine refs if external ref is provided
    const combinedRef = (node: HTMLDivElement | null) => {
      if (formRef.current !== node) {
        (formRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    };

    const containerStyle: React.CSSProperties = {
      minHeight: isLoading ? '100px' : undefined,
      ...style,
    };

    return (
      <div
        ref={combinedRef}
        className={className}
        style={containerStyle}
        data-hubspot-form={`${portalId}-${formId}`}
        data-loading={isLoading}
        data-loaded={isLoaded}
        data-error={hasError}
        {...rest}
      >
        {isLoading && !isLoaded && (loading || <DefaultLoading />)}
        {hasError && (error || <DefaultError error={formError} />)}
      </div>
    );
  }
);

HubSpotForm.displayName = 'HubSpotForm';
