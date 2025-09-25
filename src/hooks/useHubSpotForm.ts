import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import type { UseHubSpotFormOptions, UseHubSpotFormReturn } from '../types';
import { loadHubSpotScript, waitForHubSpot } from '../utils/script-loader';

export const useHubSpotForm = ({
  portalId,
  formId,
  options = {},
  callbacks = {},
  loadingTimeout = 10000,
}: UseHubSpotFormOptions): UseHubSpotFormReturn => {
  const formRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({
    isLoading: true,
    isLoaded: false,
    hasError: false,
    error: undefined as Error | undefined,
  });

  // Memoize options and callbacks to prevent unnecessary re-renders
  const stableOptions = useMemo(() => options, [JSON.stringify(options)]);
  const stableCallbacks = useMemo(() => callbacks, [JSON.stringify(callbacks)]);

  const createForm = useCallback(async () => {
    if (!formRef.current) return;

    const targetId = formRef.current.id || `hubspot-form-${portalId}-${formId}`;
    formRef.current.id = targetId;

    try {
      setState((prev) => ({ ...prev, isLoading: true, hasError: false, error: undefined }));

      // Load HubSpot script and wait for it to be ready
      await loadHubSpotScript();
      await waitForHubSpot(loadingTimeout);

      if (!window.hbspt) {
        throw new Error('HubSpot forms library not available');
      }

      // Create the form
      window.hbspt.create({
        portalId,
        formId,
        target: `#${targetId}`,
        ...stableOptions,
        ...stableCallbacks,
      });

      setState({ isLoading: false, isLoaded: true, hasError: false, error: undefined });
    } catch (error) {
      const formError = error instanceof Error ? error : new Error('Unknown error occurred');
      setState({ isLoading: false, isLoaded: false, hasError: true, error: formError });

      // Call error callback if provided
      if (stableCallbacks.onFormDefinitionFetchError) {
        stableCallbacks.onFormDefinitionFetchError(formError, {
          portalId,
          formId,
          target: `#${targetId}`,
        });
      }
    }
  }, [portalId, formId, stableOptions, stableCallbacks, loadingTimeout]);

  const reload = useCallback(() => {
    if (formRef.current) {
      formRef.current.innerHTML = '';
    }
    createForm();
  }, [createForm]);

  useEffect(() => {
    // Only run on client side
    if (typeof window === 'undefined') return;

    createForm();
  }, [createForm]);

  return {
    formRef,
    reload,
    ...state,
  };
};
