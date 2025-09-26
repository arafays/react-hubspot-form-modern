import { act, renderHook, waitFor } from '@testing-library/react';
import * as scriptLoader from '../utils/script-loader';
import { useHubSpotForm } from './useHubSpotForm';

// Mock the script-loader module
jest.mock('../utils/script-loader');
const mockScriptLoader = scriptLoader as jest.Mocked<typeof scriptLoader>;

describe('useHubSpotForm', () => {
  const defaultOptions = {
    portalId: '12345',
    formId: 'test-form',
  };

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Setup default mock implementations
    mockScriptLoader.loadHubSpotScript.mockResolvedValue();
    mockScriptLoader.waitForHubSpot.mockResolvedValue();

    // Mock window.hbspt
    window.hbspt = {
      create: jest.fn(),
    };

    // Mock DOM methods
    // Removed id mock to allow setting id
  });

  afterEach(() => {
    // Clean up DOM
    document.body.innerHTML = '';
  });

  describe('initial state', () => {
    it('should return correct initial state', () => {
      const { result } = renderHook(() => useHubSpotForm(defaultOptions));

      expect(result.current.isLoading).toBe(true);
      expect(result.current.isLoaded).toBe(false);
      expect(result.current.hasError).toBe(false);
      expect(result.current.error).toBeUndefined();
      expect(result.current.formRef).toBeDefined();
      expect(result.current.reload).toBeDefined();
    });
  });

  describe('form creation', () => {
    it('should create form successfully', async () => {
      const { result } = renderHook(() => useHubSpotForm(defaultOptions));

      // Mock a div element and set up the ref before triggering form creation
      const mockDiv = document.createElement('div');
      await act(() => {
        result.current.formRef(mockDiv);
      });
      await waitFor(() => {
        expect(mockScriptLoader.loadHubSpotScript).toHaveBeenCalled();
        expect(mockScriptLoader.waitForHubSpot).toHaveBeenCalledWith(10000);
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
        expect(result.current.isLoaded).toBe(true);
        expect(result.current.hasError).toBe(false);
      });

      expect(window.hbspt.create).toHaveBeenCalledWith(
        expect.objectContaining({
          portalId: '12345',
          formId: 'test-form',
          target: expect.stringMatching(/^#hubspot-form-12345-test-form/),
        })
      );
    });

    it('should handle custom loading timeout', async () => {
      const customTimeout = 5000;
      const { result } = renderHook(() =>
        useHubSpotForm({ ...defaultOptions, loadingTimeout: customTimeout })
      );

      const mockDiv = document.createElement('div');
      await act(() => {
        result.current.formRef(mockDiv);
      });

      await waitFor(() => {
        expect(mockScriptLoader.waitForHubSpot).toHaveBeenCalledWith(customTimeout);
      });
    });

    it('should pass options and callbacks to HubSpot create', async () => {
      const options = {
        redirectUrl: 'https://example.com/thank-you',
        cssClass: 'custom-form',
      };
      const callbacks = {
        onFormReady: jest.fn(),
        onFormSubmitted: jest.fn(),
      };

      const { result } = renderHook(() =>
        useHubSpotForm({
          ...defaultOptions,
          options,
          callbacks,
        })
      );

      const mockDiv = document.createElement('div');
      await act(() => {
        result.current.formRef(mockDiv);
      });

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalledWith(
          expect.objectContaining({
            portalId: '12345',
            formId: 'test-form',
            target: expect.stringMatching(/^#hubspot-form-12345-test-form/),
            redirectUrl: 'https://example.com/thank-you',
            cssClass: 'custom-form',
            onFormReady: callbacks.onFormReady,
            onFormSubmitted: callbacks.onFormSubmitted,
          })
        );
      });
    });

    it('should set proper target ID when element has no ID', async () => {
      const { result } = renderHook(() => useHubSpotForm(defaultOptions));

      const mockDiv = document.createElement('div');
      await act(() => {
        result.current.formRef(mockDiv);
      });

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalled();
      });

      expect(mockDiv.id).toBe('hubspot-form-12345-test-form');
    });
    it('should use existing ID when element has one', async () => {
      const { result } = renderHook(() => useHubSpotForm(defaultOptions));

      const mockDiv = document.createElement('div');
      mockDiv.id = 'custom-form-id';
      await act(() => {
        result.current.formRef(mockDiv);
      });

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalled();
      });

      expect(mockDiv.id).toBe('custom-form-id');
      expect(window.hbspt.create).toHaveBeenCalledWith(
        expect.objectContaining({
          target: '#custom-form-id',
        })
      );
    });

    describe('error handling', () => {
      it('should handle script loading errors', async () => {
        const error = new Error('Script loading failed');
        mockScriptLoader.loadHubSpotScript.mockRejectedValue(error);

        const { result } = renderHook(() => useHubSpotForm(defaultOptions));

        const mockDiv = document.createElement('div');
        await act(async () => {
          result.current.formRef(mockDiv);
          await result.current.reload();
        });

        await waitFor(() => {
          expect(result.current.isLoading).toBe(false);
          expect(result.current.isLoaded).toBe(false);
          expect(result.current.hasError).toBe(true);
          expect(result.current.error).toBe(error);
        });
      });

      it('should handle HubSpot not available error', async () => {
        // Mock successful script loading but no hbspt global
        mockScriptLoader.loadHubSpotScript.mockResolvedValue();
        mockScriptLoader.waitForHubSpot.mockResolvedValue();
        delete (window as any).hbspt;

        const { result } = renderHook(() => useHubSpotForm(defaultOptions));

        const mockDiv = document.createElement('div');
        await act(async () => {
          result.current.formRef(mockDiv);
          await result.current.reload();
        });

        await waitFor(() => {
          expect(result.current.hasError).toBe(true);
          expect(result.current.error?.message).toBe('HubSpot forms library not available');
        });
      });

      it('should call onFormDefinitionFetchError callback on error', async () => {
        const error = new Error('Form definition error');
        const onFormDefinitionFetchError = jest.fn();

        mockScriptLoader.loadHubSpotScript.mockRejectedValue(error);

        const { result } = renderHook(() =>
          useHubSpotForm({
            ...defaultOptions,
            callbacks: { onFormDefinitionFetchError },
          })
        );

        const mockDiv = document.createElement('div');
        await act(async () => {
          result.current.formRef(mockDiv);
          await result.current.reload();
        });

        await waitFor(() => {
          expect(result.current.hasError).toBe(true);
        });

        expect(onFormDefinitionFetchError).toHaveBeenCalledWith(
          error,
          expect.objectContaining({
            portalId: '12345',
            formId: 'test-form',
          })
        );
      });

      it('should handle non-Error exceptions', async () => {
        const nonError = 'String error';
        mockScriptLoader.loadHubSpotScript.mockRejectedValue(nonError);

        const { result } = renderHook(() => useHubSpotForm(defaultOptions));

        const mockDiv = document.createElement('div');
        await act(async () => {
          result.current.formRef(mockDiv);
          await result.current.reload();
        });

        await waitFor(() => {
          expect(result.current.hasError).toBe(true);
          expect(result.current.error?.message).toBe('Unknown error occurred');
        });
      });
    });

    describe('reload functionality', () => {
      it('should reload form and clear previous content', async () => {
        const { result } = renderHook(() => useHubSpotForm(defaultOptions));

        const mockDiv = document.createElement('div');
        mockDiv.innerHTML = '<div>Previous content</div>';
        await act(async () => {
          result.current.formRef(mockDiv);
          await result.current.reload();
        });

        // Wait for initial load
        await waitFor(() => {
          expect(result.current.isLoaded).toBe(true);
        });

        // Reset mocks to test reload
        jest.clearAllMocks();
        mockScriptLoader.loadHubSpotScript.mockResolvedValue();
        mockScriptLoader.waitForHubSpot.mockResolvedValue();

        // Trigger reload
        await act(async () => {
          await result.current.reload();
        });

        expect(mockDiv.innerHTML).toBe('');

        await waitFor(() => {
          expect(mockScriptLoader.loadHubSpotScript).toHaveBeenCalled();
          expect(window.hbspt.create).toHaveBeenCalled();
        });
      });

      it('should handle reload when ref is null', async () => {
        const { result } = renderHook(() => useHubSpotForm(defaultOptions));

        await act(() => {
          result.current.formRef(null);
        });

        // Should not throw error
        expect(() => {
          result.current.reload();
        }).not.toThrow();
      });
    });

    describe('memoization', () => {
      it('should memoize options to prevent unnecessary re-renders', () => {
        const options = { redirectUrl: 'https://example.com' };

        const { result, rerender } = renderHook(
          ({ options }) => useHubSpotForm({ ...defaultOptions, options }),
          { initialProps: { options } }
        );

        const firstReload = result.current.reload;

        // Rerender with same options object - reload function should remain the same
        rerender({ options });

        expect(result.current.reload).toBe(firstReload);
      });

      it('should memoize callbacks to prevent unnecessary re-renders', () => {
        const callbacks = { onFormReady: jest.fn() };

        const { result, rerender } = renderHook(
          ({ callbacks }) => useHubSpotForm({ ...defaultOptions, callbacks }),
          { initialProps: { callbacks } }
        );

        const firstReload = result.current.reload;

        // Rerender with same callbacks object - reload function should remain the same
        rerender({ callbacks });

        expect(result.current.reload).toBe(firstReload);
      });

      it('should recreate form when options change', async () => {
        const { result, rerender } = renderHook(
          ({ options }) => useHubSpotForm({ ...defaultOptions, options }),
          { initialProps: { options: { redirectUrl: 'https://example.com/1' } } }
        );

        const mockDiv = document.createElement('div');
        await act(() => {
          result.current.formRef(mockDiv);
        });

        // Wait for initial creation
        await waitFor(() => {
          expect(window.hbspt.create).toHaveBeenCalledTimes(1);
        });

        // Clear mocks and change options
        jest.clearAllMocks();
        mockScriptLoader.loadHubSpotScript.mockResolvedValue();
        mockScriptLoader.waitForHubSpot.mockResolvedValue();

        rerender({ options: { redirectUrl: 'https://example.com/2' } });

        act(async () => {
          await result.current.reload();
        });

        await waitFor(() => {
          expect(window.hbspt.create).toHaveBeenCalledWith(
            expect.objectContaining({
              redirectUrl: 'https://example.com/2',
            })
          );
        });
      });
    });

    describe('server-side rendering', () => {
      it.skip('should not run on server side', () => {
        // Mock server environment by setting IS_CLIENT to false
        const originalIS_CLIENT = require('./useHubSpotForm').IS_CLIENT;
        (require('./useHubSpotForm') as any).IS_CLIENT = false;

        const { result } = renderHook(() => useHubSpotForm(defaultOptions));

        // Should still return initial state but not attempt to load
        expect(result.current.isLoading).toBe(true);
        expect(result.current.isLoaded).toBe(false);
        expect(mockScriptLoader.loadHubSpotScript).not.toHaveBeenCalled();

        // Restore IS_CLIENT
        (require('./useHubSpotForm') as any).IS_CLIENT = originalIS_CLIENT;
      });
    });

    describe('form ref handling', () => {
      it('should not create form when ref is null', async () => {
        const { result } = renderHook(() => useHubSpotForm(defaultOptions));

        await act(() => {
          result.current.formRef(null);
        });

        // Wait a bit to see if creation is attempted
        await new Promise((resolve) => setTimeout(resolve, 100));

        expect(mockScriptLoader.loadHubSpotScript).not.toHaveBeenCalled();
        expect(window.hbspt.create).not.toHaveBeenCalled();
      });
    });
  });
});
