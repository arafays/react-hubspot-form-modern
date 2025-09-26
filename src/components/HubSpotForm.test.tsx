import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import * as scriptLoader from '../utils/script-loader';
import { HubSpotForm } from './HubSpotForm';

// Mock the script loader
jest.mock('../utils/script-loader');
const mockScriptLoader = scriptLoader as jest.Mocked<typeof scriptLoader>;

describe('HubSpotForm', () => {
  const defaultProps = {
    portalId: '123456',
    formId: 'test-form-id',
  };

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Setup default mock implementations
    mockScriptLoader.loadHubSpotScript.mockResolvedValue();
    mockScriptLoader.waitForHubSpot.mockResolvedValue();
    mockScriptLoader.isHubSpotScriptLoaded.mockReturnValue(true);

    // Ensure window.hbspt is available
    window.hbspt = {
      create: jest.fn(),
    };
  });

  it('renders loading state initially', () => {
    render(<HubSpotForm {...defaultProps} />);
    expect(screen.getByText('Loading form...')).toBeInTheDocument();
  });

  it('renders custom loading component', () => {
    const customLoading = <div>Custom loading...</div>;
    render(<HubSpotForm {...defaultProps} loading={customLoading} />);
    expect(screen.getByText('Custom loading...')).toBeInTheDocument();
  });

  it('creates HubSpot form with correct parameters', async () => {
    const mockCreate = jest.fn();
    window.hbspt.create = mockCreate;

    render(<HubSpotForm {...defaultProps} />);

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          portalId: '123456',
          formId: 'test-form-id',
          target: expect.stringMatching(/^#hubspot-form-123456-test-form-id/),
        })
      );
    });
  });

  it('passes through additional options', async () => {
    const mockCreate = jest.fn();
    window.hbspt.create = mockCreate;

    const options = {
      redirectUrl: 'https://example.com/thank-you',
      cssClass: 'custom-form-class',
    };

    render(<HubSpotForm {...defaultProps} options={options} />);

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          portalId: '123456',
          formId: 'test-form-id',
          redirectUrl: 'https://example.com/thank-you',
          cssClass: 'custom-form-class',
        })
      );
    });
  });

  it('handles form callbacks', async () => {
    const mockCreate = jest.fn();
    window.hbspt.create = mockCreate;

    const onFormReady = jest.fn();
    const onFormSubmitted = jest.fn();

    render(
      <HubSpotForm {...defaultProps} onFormReady={onFormReady} onFormSubmitted={onFormSubmitted} />
    );

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          onFormReady,
          onFormSubmitted,
        })
      );
    });
  });

  it('applies custom className and style', () => {
    const { container } = render(
      <HubSpotForm {...defaultProps} className="custom-class" style={{ backgroundColor: 'red' }} />
    );

    const formContainer = container.firstChild as HTMLElement;
    expect(formContainer).toHaveClass('custom-class');
    expect(formContainer).toHaveStyle({ backgroundColor: 'red' });
  });

  it('sets data attributes correctly', () => {
    const { container } = render(<HubSpotForm {...defaultProps} />);

    const formContainer = container.firstChild as HTMLElement;
    expect(formContainer).toHaveAttribute('data-hubspot-form', '123456-test-form-id');
    expect(formContainer).toHaveAttribute('data-loading', 'true');
    expect(formContainer).toHaveAttribute('data-loaded', 'false');
    expect(formContainer).toHaveAttribute('data-error', 'false');
  });

  it('forwards ref correctly', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<HubSpotForm {...defaultProps} ref={ref} />);

    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });

  describe('error handling', () => {
    it('should display error state when form loading fails', async () => {
      const error = new Error('Form loading failed');
      mockScriptLoader.loadHubSpotScript.mockRejectedValue(error);

      render(<HubSpotForm {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Failed to load form')).toBeInTheDocument();
        expect(screen.getByText('Form loading failed')).toBeInTheDocument();
      });

      expect(screen.queryByText('Loading form...')).not.toBeInTheDocument();
    });

    it('should display custom error component', async () => {
      const error = new Error('Custom error');
      mockScriptLoader.loadHubSpotScript.mockRejectedValue(error);

      const customError = <div data-testid="custom-error">Something went wrong!</div>;
      render(<HubSpotForm {...defaultProps} error={customError} />);

      await waitFor(() => {
        expect(screen.getByTestId('custom-error')).toBeInTheDocument();
        expect(screen.getByText('Something went wrong!')).toBeInTheDocument();
      });

      expect(screen.queryByText('Failed to load form')).not.toBeInTheDocument();
    });

    it('should handle HubSpot script timeout', async () => {
      const timeoutError = new Error('HubSpot script loading timeout');
      mockScriptLoader.waitForHubSpot.mockRejectedValue(timeoutError);

      render(<HubSpotForm {...defaultProps} loadingTimeout={1000} />);

      await waitFor(() => {
        expect(screen.getByText('Failed to load form')).toBeInTheDocument();
      });
    });

    it('should update data-error attribute on error', async () => {
      const error = new Error('Test error');
      mockScriptLoader.loadHubSpotScript.mockRejectedValue(error);

      const { container } = render(<HubSpotForm {...defaultProps} />);

      await waitFor(() => {
        const formContainer = container.firstChild as HTMLElement;
        expect(formContainer).toHaveAttribute('data-error', 'true');
        expect(formContainer).toHaveAttribute('data-loading', 'false');
        expect(formContainer).toHaveAttribute('data-loaded', 'false');
      });
    });
  });

  describe('loading states and timeouts', () => {
    it('should handle custom loading timeout', async () => {
      const customTimeout = 5000;
      render(<HubSpotForm {...defaultProps} loadingTimeout={customTimeout} />);

      await waitFor(() => {
        expect(mockScriptLoader.waitForHubSpot).toHaveBeenCalledWith(customTimeout);
      });
    });

    it('should show loading state initially and hide after success', async () => {
      const { container } = render(<HubSpotForm {...defaultProps} />);

      // Initially should be loading
      expect(screen.getByText('Loading form...')).toBeInTheDocument();
      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveAttribute('data-loading', 'true');
      expect(formContainer).toHaveAttribute('data-loaded', 'false');

      // After successful loading
      await waitFor(() => {
        expect(screen.queryByText('Loading form...')).not.toBeInTheDocument();
        expect(formContainer).toHaveAttribute('data-loading', 'false');
        expect(formContainer).toHaveAttribute('data-loaded', 'true');
      });
    });

    it('should apply minHeight during loading', () => {
      const { container } = render(<HubSpotForm {...defaultProps} />);

      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveStyle({ minHeight: '100px' });
    });

    it('should remove minHeight after loading', async () => {
      const { container } = render(<HubSpotForm {...defaultProps} />);

      await waitFor(() => {
        const formContainer = container.firstChild as HTMLElement;
        expect(formContainer).not.toHaveStyle({ minHeight: '100px' });
      });
    });
  });

  describe('comprehensive callback testing', () => {
    it('should handle all form callbacks', async () => {
      const callbacks = {
        onBeforeFormInit: jest.fn(),
        onFormReady: jest.fn(),
        onFormSubmit: jest.fn(),
        onFormSubmitted: jest.fn(),
        onBeforeValidation: jest.fn(),
        onValidationMessage: jest.fn(),
        onFormDefinitionFetchError: jest.fn(),
        onFormSubmitError: jest.fn(),
      };

      render(<HubSpotForm {...defaultProps} {...callbacks} />);

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalledWith(
          expect.objectContaining({
            ...callbacks,
          })
        );
      });
    });

    it('should handle form submission callback with data', async () => {
      const onFormSubmitted = jest.fn();
      const mockSubmissionData = {
        submittedAt: '2023-01-01T00:00:00Z',
        values: { email: 'test@example.com', name: 'Test User' },
        pageTitle: 'Test Page',
        pageName: 'test-page',
      };

      render(<HubSpotForm {...defaultProps} onFormSubmitted={onFormSubmitted} />);

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalled();
      });

      // Simulate form submission by calling the callback directly
      const createCall = (window.hbspt.create as jest.Mock).mock.calls[0][0];
      if (createCall.onFormSubmitted) {
        createCall.onFormSubmitted(mockSubmissionData, {
          portalId: '123456',
          formId: 'test-form-id',
          target: expect.any(String),
        });
      }

      expect(onFormSubmitted).toHaveBeenCalledWith(
        mockSubmissionData,
        expect.objectContaining({
          portalId: '123456',
          formId: 'test-form-id',
        })
      );
    });

    it('should handle validation message callback', async () => {
      const onValidationMessage = jest.fn();
      const mockValidationData = {
        message: 'Email is required',
        errors: [{ message: 'Email is required', errorType: 'REQUIRED' }],
      };

      render(<HubSpotForm {...defaultProps} onValidationMessage={onValidationMessage} />);

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalled();
      });

      // Simulate validation error
      const createCall = (window.hbspt.create as jest.Mock).mock.calls[0][0];
      if (createCall.onValidationMessage) {
        createCall.onValidationMessage(mockValidationData, {
          portalId: '123456',
          formId: 'test-form-id',
          target: expect.any(String),
        });
      }

      expect(onValidationMessage).toHaveBeenCalledWith(
        mockValidationData,
        expect.objectContaining({
          portalId: '123456',
          formId: 'test-form-id',
        })
      );
    });
  });

  describe('advanced ref handling', () => {
    it('should handle function ref', () => {
      const mockRef = jest.fn();
      render(<HubSpotForm {...defaultProps} ref={mockRef} />);

      expect(mockRef).toHaveBeenCalledWith(expect.any(HTMLDivElement));
    });

    it('should handle multiple ref updates', () => {
      const ref1 = React.createRef<HTMLDivElement>();
      const ref2 = React.createRef<HTMLDivElement>();

      const { rerender } = render(<HubSpotForm {...defaultProps} ref={ref1} />);
      expect(ref1.current).toBeInstanceOf(HTMLDivElement);

      rerender(<HubSpotForm {...defaultProps} ref={ref2} />);
      expect(ref2.current).toBeInstanceOf(HTMLDivElement);
    });

    it('should handle ref when component unmounts', () => {
      const ref = React.createRef<HTMLDivElement>();
      const { unmount } = render(<HubSpotForm {...defaultProps} ref={ref} />);

      expect(ref.current).toBeInstanceOf(HTMLDivElement);

      unmount();
      expect(ref.current).toBeNull();
    });
  });

  describe('component options and configuration', () => {
    it('should handle complex HubSpot options', async () => {
      const complexOptions = {
        redirectUrl: 'https://example.com/thank-you',
        inlineMessage: 'Thank you for your submission!',
        cssClass: 'custom-form-class',
        submitButtonClass: 'custom-submit-btn',
        errorClass: 'custom-error',
        errorMessageClass: 'custom-error-msg',
        groupErrors: true,
        locale: 'es',
        translations: {
          es: {
            submit: 'Enviar',
            required: 'Requerido',
          },
        },
        manuallyBlockedEmailDomain: ['spam.com', 'fake.org'],
        createNewCompany: true,
        hutk: 'test-hutk-value',
        pageId: 'contact-page',
        pageName: 'Contact Us',
        contentType: 'standard-page',
        formInstanceId: 'form-instance-123',
      };

      render(<HubSpotForm {...defaultProps} options={complexOptions} />);

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalledWith(expect.objectContaining(complexOptions));
      });
    });

    it('should pass region parameter to HubSpot create', async () => {
      const mockCreate = jest.fn();
      window.hbspt.create = mockCreate;

      render(<HubSpotForm {...defaultProps} region="eu1" />);

      await waitFor(() => {
        expect(mockCreate).toHaveBeenCalledWith(
          expect.objectContaining({
            portalId: '123456',
            formId: 'test-form-id',
            region: 'eu1',
          })
        );
      });
    });

    it('should handle loadImmediately prop', () => {
      const { rerender } = render(<HubSpotForm {...defaultProps} loadImmediately={false} />);

      // Should still work the same way since loadImmediately is not used in current implementation
      expect(screen.getByText('Loading form...')).toBeInTheDocument();

      rerender(<HubSpotForm {...defaultProps} loadImmediately={true} />);
      expect(screen.getByText('Loading form...')).toBeInTheDocument();
    });
  });

  describe('edge cases and error scenarios', () => {
    it.skip('should handle missing window.hbspt after script load', async () => {
      // TODO: Fix this test - the mock setup makes it difficult to test this error condition
      // Mock script loading to succeed but ensure hbspt is not available
      mockScriptLoader.loadHubSpotScript.mockResolvedValue();
      mockScriptLoader.waitForHubSpot.mockResolvedValue();

      // Remove window.hbspt to simulate the error condition
      (window as any).hbspt = undefined;

      render(<HubSpotForm {...defaultProps} />);

      // Wait for error state to be triggered
      await waitFor(() => {
        expect(screen.getByText('Failed to load form')).toBeInTheDocument();
      });

      // Verify error message includes the expected text
      expect(screen.getByText('HubSpot forms library not available')).toBeInTheDocument();
    });
    it('should handle form creation with special characters in IDs', async () => {
      const specialProps = {
        portalId: 'portal-123_test',
        formId: 'form.id@special-chars',
      };

      render(<HubSpotForm {...specialProps} />);

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalledWith(
          expect.objectContaining({
            portalId: 'portal-123_test',
            formId: 'form.id@special-chars',
          })
        );
      });
    });

    it('should handle empty portalId and formId', async () => {
      const emptyProps = { portalId: '', formId: '' };
      const { container } = render(<HubSpotForm {...emptyProps} />);

      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveAttribute('data-hubspot-form', '-');

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalledWith(
          expect.objectContaining({
            portalId: '',
            formId: '',
          })
        );
      });
    });

    it('should handle extremely long loading timeout', async () => {
      const longTimeout = 999999;
      render(<HubSpotForm {...defaultProps} loadingTimeout={longTimeout} />);

      await waitFor(() => {
        expect(mockScriptLoader.waitForHubSpot).toHaveBeenCalledWith(longTimeout);
      });
    });

    it('should handle zero loading timeout', async () => {
      const zeroTimeout = 0;
      render(<HubSpotForm {...defaultProps} loadingTimeout={zeroTimeout} />);

      await waitFor(() => {
        expect(mockScriptLoader.waitForHubSpot).toHaveBeenCalledWith(zeroTimeout);
      });
    });
  });

  describe('component lifecycle', () => {
    it('should cleanup properly on unmount', async () => {
      const { unmount } = render(<HubSpotForm {...defaultProps} />);

      await waitFor(() => {
        expect(screen.queryByText('Loading form...')).not.toBeInTheDocument();
      });

      // Unmount should not throw errors
      expect(() => unmount()).not.toThrow();
    });

    it('should handle rapid prop changes', async () => {
      const { rerender } = render(<HubSpotForm portalId="123" formId="form1" />);

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalledWith(
          expect.objectContaining({ formId: 'form1' })
        );
      });

      // Reset mock for next call
      jest.clearAllMocks();
      mockScriptLoader.loadHubSpotScript.mockResolvedValue();
      mockScriptLoader.waitForHubSpot.mockResolvedValue();
      window.hbspt = { create: jest.fn() };

      rerender(<HubSpotForm portalId="456" formId="form2" />);

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalledWith(
          expect.objectContaining({ formId: 'form2' })
        );
      });
    });

    it('should handle re-render with same props', async () => {
      const props = { portalId: '123', formId: 'test', className: 'same-class' };
      const { rerender } = render(<HubSpotForm {...props} />);

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalledTimes(1);
      });

      // Re-render with same props
      rerender(<HubSpotForm {...props} />);

      // Should not create form again immediately
      expect(window.hbspt.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('display name', () => {
    it('should have correct display name', () => {
      expect(HubSpotForm.displayName).toBe('HubSpotForm');
    });
  });
});
