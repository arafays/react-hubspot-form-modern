// Allow assignment to window.hbspt in tests
declare global {
  interface Window {
    hbspt: any;
  }
}

import {
  isHubSpotScriptLoaded,
  loadHubSpotScript,
  resetScriptState,
  waitForHubSpot,
} from './script-loader';

describe('script-loader', () => {
  const HUBSPOT_SCRIPT_URL = 'https://js.hsforms.net/forms/embed/v2.js';

  beforeEach(() => {
    // Reset DOM state
    document.head.innerHTML = '';
    document.body.innerHTML = '';

    // Reset window.hbspt
    delete (window as any).hbspt;

    // Reset module state
    resetScriptState();

    // Clear any existing timers
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  afterEach(() => {
    // Clean up timers
    jest.clearAllTimers();

    // Reset module state
    resetScriptState();
  });

  describe('loadHubSpotScript', () => {
    it('should load script successfully when not already loaded', async () => {
      // Mock successful script loading
      const mockScript = document.createElement('script');
      const createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue(mockScript);
      const appendChildSpy = jest.spyOn(document.head, 'appendChild').mockImplementation((node) => {
        // Simulate successful loading
        setTimeout(() => {
          if (mockScript.onload) {
            (mockScript.onload as any)();
          }
        }, 10);
        return node;
      });

      const promise = loadHubSpotScript();

      expect(createElementSpy).toHaveBeenCalledWith('script');
      expect(mockScript.src).toBe(HUBSPOT_SCRIPT_URL);
      expect(mockScript.async).toBe(true);
      expect(mockScript.defer).toBe(true);
      expect(appendChildSpy).toHaveBeenCalledWith(mockScript);

      await expect(promise).resolves.toBeUndefined();

      createElementSpy.mockRestore();
      appendChildSpy.mockRestore();
    });

    it('should return resolved promise if script is already loaded', async () => {
      // Simulate already loaded state
      window.hbspt = { create: jest.fn() };

      // First load
      const mockScript = document.createElement('script');
      const createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue(mockScript);
      const appendChildSpy = jest.spyOn(document.head, 'appendChild').mockImplementation((node) => {
        setTimeout(() => {
          if (mockScript.onload) {
            (mockScript.onload as any)();
          }
        }, 10);
        return node;
      });

      await loadHubSpotScript();

      // Clear spies for second call
      createElementSpy.mockClear();
      appendChildSpy.mockClear();

      // Second load should return immediately
      const secondPromise = loadHubSpotScript();
      await expect(secondPromise).resolves.toBeUndefined();

      // Should not create new script
      expect(createElementSpy).not.toHaveBeenCalled();
      expect(appendChildSpy).not.toHaveBeenCalled();

      createElementSpy.mockRestore();
      appendChildSpy.mockRestore();
    });

    it('should reuse existing promise if script is currently loading', async () => {
      const mockScript = document.createElement('script');
      const createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue(mockScript);
      const appendChildSpy = jest.spyOn(document.head, 'appendChild').mockImplementation((node) => {
        // Simulate delayed loading
        setTimeout(() => {
          if (mockScript.onload) {
            (mockScript.onload as any)();
          }
        }, 100);
        return node;
      });

      // Start loading
      const firstPromise = loadHubSpotScript();

      // Start loading again immediately
      const secondPromise = loadHubSpotScript();

      // Both should be the same promise
      expect(firstPromise).toBe(secondPromise);

      // Should only create one script
      expect(createElementSpy).toHaveBeenCalledTimes(1);
      expect(appendChildSpy).toHaveBeenCalledTimes(1);

      await expect(firstPromise).resolves.toBeUndefined();
      await expect(secondPromise).resolves.toBeUndefined();

      createElementSpy.mockRestore();
      appendChildSpy.mockRestore();
    });

    it('should handle existing script in DOM with hbspt available', async () => {
      // Create existing script in DOM
      const existingScript = document.createElement('script');
      existingScript.src = HUBSPOT_SCRIPT_URL;
      document.head.appendChild(existingScript);

      // Mock hbspt being available
      window.hbspt = { create: jest.fn() };

      const querySelectorSpy = jest
        .spyOn(document, 'querySelector')
        .mockReturnValue(existingScript);

      const promise = loadHubSpotScript();
      await expect(promise).resolves.toBeUndefined();

      expect(querySelectorSpy).toHaveBeenCalledWith(`script[src="${HUBSPOT_SCRIPT_URL}"]`);

      querySelectorSpy.mockRestore();
    });

    it('should handle existing script in DOM without hbspt available', async () => {
      // Create existing script in DOM
      const existingScript = document.createElement('script');
      existingScript.src = HUBSPOT_SCRIPT_URL;
      document.head.appendChild(existingScript);

      // Ensure hbspt is not available initially
      delete (window as any).hbspt;

      const querySelectorSpy = jest
        .spyOn(document, 'querySelector')
        .mockReturnValue(existingScript);
      const addEventListenerSpy = jest
        .spyOn(existingScript, 'addEventListener')
        .mockImplementation((event, callback) => {
          if (event === 'load') {
            setTimeout(() => {
              window.hbspt = { create: jest.fn() };
              (callback as any)();
            }, 10);
          }
          return undefined as any;
        });

      const promise = loadHubSpotScript();
      await expect(promise).resolves.toBeUndefined();

      expect(addEventListenerSpy).toHaveBeenCalledWith('load', expect.any(Function));
      expect(addEventListenerSpy).toHaveBeenCalledWith('error', expect.any(Function));

      querySelectorSpy.mockRestore();
      addEventListenerSpy.mockRestore();
    });

    it('should handle script loading error', async () => {
      const mockScript = document.createElement('script');
      const createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue(mockScript);
      const appendChildSpy = jest.spyOn(document.head, 'appendChild').mockImplementation((node) => {
        // Simulate loading error
        setTimeout(() => {
          if (mockScript.onerror) {
            (mockScript.onerror as any)();
          }
        }, 10);
        return node;
      });

      const promise = loadHubSpotScript();
      await expect(promise).rejects.toThrow('Failed to load HubSpot forms script');

      // After error, should be able to retry
      const retryPromise = loadHubSpotScript();
      expect(retryPromise).not.toBe(promise);

      createElementSpy.mockRestore();
      appendChildSpy.mockRestore();
    });

    it('should handle existing script loading error', async () => {
      // Create existing script in DOM
      const existingScript = document.createElement('script');
      existingScript.src = HUBSPOT_SCRIPT_URL;
      document.head.appendChild(existingScript);

      // Ensure hbspt is not available initially
      delete (window as any).hbspt;

      const querySelectorSpy = jest
        .spyOn(document, 'querySelector')
        .mockReturnValue(existingScript);
      const addEventListenerSpy = jest
        .spyOn(existingScript, 'addEventListener')
        .mockImplementation((event, callback) => {
          if (event === 'error') {
            setTimeout(() => (callback as any)(new Error('Script error')), 10);
          }
          return undefined as any;
        });

      const promise = loadHubSpotScript();
      await expect(promise).rejects.toThrow('Script error');

      querySelectorSpy.mockRestore();
      addEventListenerSpy.mockRestore();
    });
  });

  describe('isHubSpotScriptLoaded', () => {
    it('should return false initially', () => {
      expect(isHubSpotScriptLoaded()).toBe(false);
    });

    it('should return false when window.hbspt is not available', () => {
      expect(isHubSpotScriptLoaded()).toBe(false);
    });

    it('should return true when script is loaded and hbspt is available', async () => {
      const mockScript = document.createElement('script');
      const createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue(mockScript);
      const appendChildSpy = jest.spyOn(document.head, 'appendChild').mockImplementation((node) => {
        setTimeout(() => {
          window.hbspt = { create: jest.fn() };
          if (mockScript.onload) {
            (mockScript.onload as any)();
          }
        }, 10);
        return node;
      });

      expect(isHubSpotScriptLoaded()).toBe(false);

      await loadHubSpotScript();

      expect(isHubSpotScriptLoaded()).toBe(true);

      createElementSpy.mockRestore();
      appendChildSpy.mockRestore();
    });

    it('should return false in server environment', () => {
      const originalWindow = global.window;
      delete (global as any).window;

      expect(isHubSpotScriptLoaded()).toBe(false);

      global.window = originalWindow;
    });
  });

  describe('waitForHubSpot', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should resolve immediately if HubSpot is already loaded', async () => {
      // Mock already loaded state
      window.hbspt = { create: jest.fn() };

      // Manually trigger the internal loaded state (simulate previous successful load)
      const mockScript = document.createElement('script');
      const createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue(mockScript);
      const appendChildSpy = jest.spyOn(document.head, 'appendChild').mockImplementation((node) => {
        if (mockScript.onload) {
          (mockScript.onload as any)();
        }
        return node;
      });

      await loadHubSpotScript();

      createElementSpy.mockRestore();
      appendChildSpy.mockRestore();

      const promise = waitForHubSpot();
      await expect(promise).resolves.toBeUndefined();
    });

    it('should wait and resolve when HubSpot becomes available', async () => {
      const promise = waitForHubSpot();

      // Simulate HubSpot becoming available after some time
      setTimeout(() => {
        window.hbspt = { create: jest.fn() };

        // Manually set the internal loaded state
        const mockScript = document.createElement('script');
        const createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue(mockScript);
        const appendChildSpy = jest
          .spyOn(document.head, 'appendChild')
          .mockImplementation(() => mockScript);

        // Simulate successful load to set internal state
        loadHubSpotScript().then(() => {
          createElementSpy.mockRestore();
          appendChildSpy.mockRestore();
        });

        if (mockScript.onload) {
          (mockScript.onload as any)();
        }
      }, 500);

      // Fast-forward time
      jest.advanceTimersByTime(600);

      await expect(promise).resolves.toBeUndefined();
    });

    it('should reject on timeout with default timeout', async () => {
      const promise = waitForHubSpot();

      // Fast-forward past default timeout (10 seconds)
      jest.advanceTimersByTime(10001);

      await expect(promise).rejects.toThrow('HubSpot script loading timeout');
    });

    it('should reject on timeout with custom timeout', async () => {
      const customTimeout = 5000;
      const promise = waitForHubSpot(customTimeout);

      // Fast-forward past custom timeout
      jest.advanceTimersByTime(customTimeout + 1);

      await expect(promise).rejects.toThrow('HubSpot script loading timeout');
    });

    it('should check for HubSpot availability at regular intervals', async () => {
      const promise = waitForHubSpot();

      // Fast-forward by several intervals but not to timeout
      jest.advanceTimersByTime(500);

      // HubSpot still not available, should not resolve yet
      expect(Promise.race([promise, Promise.resolve('not-resolved')])).resolves.toBe(
        'not-resolved'
      );

      // Make HubSpot available
      window.hbspt = { create: jest.fn() };

      // Mock the internal loaded state
      const mockScript = document.createElement('script');
      const createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue(mockScript);
      const appendChildSpy = jest
        .spyOn(document.head, 'appendChild')
        .mockImplementation(() => mockScript);

      await loadHubSpotScript().then(() => {
        createElementSpy.mockRestore();
        appendChildSpy.mockRestore();
      });

      if (mockScript.onload) {
        (mockScript.onload as any)();
      }

      // Advance to next interval check
      jest.advanceTimersByTime(100);

      await expect(promise).resolves.toBeUndefined();
    });

    it('should clean up interval on resolution', async () => {
      const clearIntervalSpy = jest.spyOn(global, 'clearInterval');

      // Make HubSpot available
      window.hbspt = { create: jest.fn() };

      // Mock internal loaded state
      const mockScript = document.createElement('script');
      const createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue(mockScript);
      const appendChildSpy = jest
        .spyOn(document.head, 'appendChild')
        .mockImplementation(() => mockScript);

      await loadHubSpotScript();

      if (mockScript.onload) {
        (mockScript.onload as any)();
      }

      createElementSpy.mockRestore();
      appendChildSpy.mockRestore();

      await waitForHubSpot();

      expect(clearIntervalSpy).toHaveBeenCalled();

      clearIntervalSpy.mockRestore();
    });

    it('should clean up interval on timeout', async () => {
      const clearIntervalSpy = jest.spyOn(global, 'clearInterval');

      const promise = waitForHubSpot(1000);

      // Fast-forward past timeout
      jest.advanceTimersByTime(1001);

      await expect(promise).rejects.toThrow('HubSpot script loading timeout');
      expect(clearIntervalSpy).toHaveBeenCalled();

      clearIntervalSpy.mockRestore();
    });
  });

  describe('resetScriptState', () => {
    it('should reset internal script state', async () => {
      // Load script first
      const mockScript = document.createElement('script');
      const createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue(mockScript);
      const appendChildSpy = jest.spyOn(document.head, 'appendChild').mockImplementation((node) => {
        setTimeout(() => {
          window.hbspt = { create: jest.fn() };
          if (mockScript.onload) {
            (mockScript.onload as any)();
          }
        }, 10);
        return node;
      });

      await loadHubSpotScript();
      expect(isHubSpotScriptLoaded()).toBe(true);

      // Reset state
      resetScriptState();

      // Should be able to load again
      const _secondPromise = loadHubSpotScript();
      expect(createElementSpy).toHaveBeenCalledTimes(2);

      createElementSpy.mockRestore();
      appendChildSpy.mockRestore();
    });

    it('should allow script reloading after reset', async () => {
      // First load
      const mockScript1 = document.createElement('script');
      const createElementSpy = jest.spyOn(document, 'createElement');

      createElementSpy.mockReturnValueOnce(mockScript1);

      const appendChildSpy = jest.spyOn(document.head, 'appendChild').mockImplementation((node) => {
        setTimeout(() => {
          window.hbspt = { create: jest.fn() };
          if ((node as HTMLScriptElement).onload) {
            ((node as HTMLScriptElement).onload as any)();
          }
        }, 10);
        return node;
      });

      await loadHubSpotScript();

      // Reset and try again
      resetScriptState();
      delete (window as any).hbspt;

      const mockScript2 = document.createElement('script');
      createElementSpy.mockReturnValueOnce(mockScript2);

      const _secondPromise = loadHubSpotScript();

      expect(createElementSpy).toHaveBeenCalledTimes(2);

      createElementSpy.mockRestore();
      appendChildSpy.mockRestore();
    });
  });

  describe('edge cases and error scenarios', () => {
    it('should handle missing document.head', () => {
      const originalHead = document.head;
      delete (document as any).head;

      expect(() => loadHubSpotScript()).not.toThrow();

      // Restore head
      (document as any).head = originalHead;
    });

    it('should handle script creation failure', () => {
      const createElementSpy = jest.spyOn(document, 'createElement').mockImplementation(() => {
        throw new Error('Failed to create script');
      });

      expect(loadHubSpotScript()).rejects.toThrow();

      createElementSpy.mockRestore();
    });

    it('should handle multiple concurrent loads with different outcomes', async () => {
      let scriptCallCount = 0;
      const createElementSpy = jest.spyOn(document, 'createElement').mockImplementation(() => {
        scriptCallCount++;
        const mockScript = document.createElement('script');

        if (scriptCallCount === 1) {
          // First call succeeds
          const _appendChildSpy = jest
            .spyOn(document.head, 'appendChild')
            .mockImplementation((node) => {
              setTimeout(() => {
                window.hbspt = { create: jest.fn() };
                if (mockScript.onload) {
                  (mockScript.onload as any)();
                }
              }, 50);
              return node;
            });
        }

        return mockScript;
      });

      // Start multiple loads
      const promise1 = loadHubSpotScript();
      const promise2 = loadHubSpotScript();
      const promise3 = loadHubSpotScript();

      // All should resolve to the same promise
      expect(promise1).toBe(promise2);
      expect(promise2).toBe(promise3);

      await Promise.all([promise1, promise2, promise3]);

      // Should only create one script
      expect(scriptCallCount).toBe(1);

      createElementSpy.mockRestore();
    });
  });
});
