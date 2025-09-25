let scriptPromise: Promise<void> | null = null;
let isScriptLoaded = false;

const HUBSPOT_SCRIPT_URL = 'https://js.hsforms.net/forms/embed/v2.js';

export const loadHubSpotScript = (): Promise<void> => {
  // If already loaded, return resolved promise
  if (isScriptLoaded) {
    return Promise.resolve();
  }

  // If already loading, return existing promise
  if (scriptPromise) {
    return scriptPromise;
  }

  // Create new loading promise
  scriptPromise = new Promise((resolve, reject) => {
    // Check if script is already in DOM
    const existingScript = document.querySelector(`script[src="${HUBSPOT_SCRIPT_URL}"]`);
    if (existingScript) {
      if (window.hbspt) {
        isScriptLoaded = true;
        resolve();
      } else {
        existingScript.addEventListener('load', () => {
          isScriptLoaded = true;
          resolve();
        });
        existingScript.addEventListener('error', reject);
      }
      return;
    }

    // Create and load script
    const script = document.createElement('script');
    script.src = HUBSPOT_SCRIPT_URL;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      isScriptLoaded = true;
      resolve();
    };

    script.onerror = () => {
      scriptPromise = null; // Reset so it can be retried
      reject(new Error('Failed to load HubSpot forms script'));
    };

    document.head.appendChild(script);
  });

  return scriptPromise;
};

export const isHubSpotScriptLoaded = (): boolean => {
  return isScriptLoaded && typeof window !== 'undefined' && !!window.hbspt;
};

export const waitForHubSpot = (timeout = 10000): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (isHubSpotScriptLoaded()) {
      resolve();
      return;
    }

    const startTime = Date.now();
    const checkInterval = setInterval(() => {
      if (isHubSpotScriptLoaded()) {
        clearInterval(checkInterval);
        resolve();
      } else if (Date.now() - startTime > timeout) {
        clearInterval(checkInterval);
        reject(new Error('HubSpot script loading timeout'));
      }
    }, 100);
  });
};

export const resetScriptState = (): void => {
  scriptPromise = null;
  isScriptLoaded = false;
};
