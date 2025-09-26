import type { ReactNode } from 'react';
import type { HubSpotCallbacks, HubSpotFormOptions } from './hubspot';

export interface HubSpotFormProps extends HubSpotCallbacks {
  /** HubSpot Portal ID */
  portalId: string;
  /** HubSpot Form ID */
  formId: string;
  /** Custom loading component to display while form is loading */
  loading?: ReactNode;
  /** Custom error component to display if form fails to load */
  error?: ReactNode;
  /** Custom CSS class for the form container */
  className?: string;
  /** Custom styles for the form container */
  style?: React.CSSProperties;
  /** Additional HubSpot form options */
  options?: Partial<Omit<HubSpotFormOptions, 'portalId' | 'formId' | 'target'>>;
  /** HubSpot data region (required for newer accounts) */
  region?: string;
  /** Loading timeout in milliseconds (default: 10000) */
  loadingTimeout?: number;
  /** Whether to load the HubSpot script immediately (default: true) */
  loadImmediately?: boolean;
}

export interface HubSpotFormState {
  isLoading: boolean;
  isLoaded: boolean;
  hasError: boolean;
  error?: Error;
}

export interface UseHubSpotFormOptions {
  portalId: string;
  formId: string;
  region?: string;
  options?: Partial<Omit<HubSpotFormOptions, 'portalId' | 'formId' | 'target'>>;
  callbacks?: HubSpotCallbacks;
  loadingTimeout?: number;
}

export interface UseHubSpotFormReturn extends HubSpotFormState {
  formRef: (el: HTMLDivElement | null) => void;
  reload: () => Promise<void>;
}
