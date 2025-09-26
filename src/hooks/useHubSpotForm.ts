import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { UseHubSpotFormOptions, UseHubSpotFormReturn } from '../types';
import { loadHubSpotScript, waitForHubSpot } from '../utils/script-loader';

export const IS_CLIENT = typeof window !== 'undefined';

export const useHubSpotForm = ({
  portalId,
  formId,
  region,
  options = {},
  callbacks = {},
  loadingTimeout = 10000,
}: UseHubSpotFormOptions): UseHubSpotFormReturn => {
  const elementRef = useRef<HTMLDivElement | null>(null);
  const formRef = useCallback((el: HTMLDivElement | null) => {
    elementRef.current = el;
  }, []);
  const [state, setState] = useState({
    isLoading: true,
    isLoaded: false,
    hasError: false,
    error: undefined as Error | undefined,
  });

  // Options and callbacks are used directly

  const createForm = useCallback(async () => {
    if (!elementRef.current) return;

    const targetId = elementRef.current.id || `hubspot-form-${portalId}-${formId}`;
    elementRef.current.id = targetId;

    try {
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
        ...(region && { region }),
        ...options,
        ...callbacks,
      });

      setState({ isLoading: false, isLoaded: true, hasError: false, error: undefined });
    } catch (error) {
      const formError = error instanceof Error ? error : new Error('Unknown error occurred');
      setState({ isLoading: false, isLoaded: false, hasError: true, error: formError });

      // Call error callback if provided
      if (callbacks.onFormDefinitionFetchError) {
        callbacks.onFormDefinitionFetchError(formError, {
          portalId,
          formId,
          target: `#${targetId}`,
        });
      }
    }
  }, [portalId, formId, region, options, callbacks, loadingTimeout]);

  const reload = useCallback(async () => {
    if (elementRef.current) {
      elementRef.current.innerHTML = '';
    }
    await createForm();
  }, [createForm]);

  useLayoutEffect(() => {
    // Only run on client side
    if (!IS_CLIENT) return;

    if (elementRef.current) createForm();
  }, [createForm]);

  return {
    formRef,
    reload,
    ...state,
  };
};
