export interface HubSpotFormData {
  [key: string]: string | number | boolean | string[];
}

export interface HubSpotSubmissionData {
  submittedAt: string;
  values: HubSpotFormData;
  pageTitle: string;
  pageName: string;
  redirectUrl?: string;
}

export interface HubSpotFormOptions {
  portalId: string;
  formId: string;
  target?: string;
  region?: string;
  redirectUrl?: string;
  inlineMessage?: string;
  cssRequired?: string;
  cssClass?: string;
  submitButtonClass?: string;
  errorClass?: string;
  errorMessageClass?: string;
  groupErrors?: boolean;
  locale?: string;
  translations?: Record<string, Record<string, string>>;
  manuallyBlockedEmailDomain?: string[];
  createNewCompany?: boolean;
  hutk?: string;
  pageId?: string;
  pageName?: string;
  contentType?: string;
  formInstanceId?: string;
  target_id?: string;
  css?: string;
}

export interface HubSpotCallbacks {
  onBeforeFormInit?: (ctx: HubSpotFormContext) => void;
  onFormReady?: (form: HTMLFormElement, ctx: HubSpotFormContext) => void;
  onFormSubmit?: (form: HTMLFormElement, ctx: HubSpotFormContext) => void;
  onFormSubmitted?: (data: HubSpotSubmissionData, ctx: HubSpotFormContext) => void;
  onBeforeValidation?: (form: HTMLFormElement, ctx: HubSpotFormContext) => void;
  onValidationMessage?: (data: HubSpotValidationData, ctx: HubSpotFormContext) => void;
  onFormDefinitionFetchError?: (error: Error, ctx: HubSpotFormContext) => void;
  onFormSubmitError?: (error: Error, ctx: HubSpotFormContext) => void;
}

export interface HubSpotFormContext {
  portalId: string;
  formId: string;
  target: string;
}

export interface HubSpotValidationData {
  message: string;
  errors: Array<{
    message: string;
    errorType: string;
  }>;
}

export interface HubSpotGlobalAPI {
  create: (options: HubSpotFormOptions & HubSpotCallbacks) => void;
}

declare global {
  interface Window {
    hbspt: HubSpotGlobalAPI;
    hsConversationsSettings?: {
      loadImmediately?: boolean;
      enableWidgetCookieBanner?: boolean;
      disableAttachment?: boolean;
      inlineEmbedSelector?: string;
      [key: string]: unknown;
    };
  }
}
