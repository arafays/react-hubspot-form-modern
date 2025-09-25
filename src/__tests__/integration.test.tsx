import { render, screen, waitFor, act } from '@testing-library/react';
import React from 'react';
import { HubSpotForm } from '../components/HubSpotForm';
import { HubSpotFormNextJS } from '../nextjs/HubSpotFormNextJS';
import { HubSpotFormServer } from '../nextjs/HubSpotFormServer';
import { useHubSpotForm } from '../hooks/useHubSpotForm';
import { 
  loadHubSpotScript, 
  isHubSpotScriptLoaded, 
  waitForHubSpot, 
  resetScriptState 
} from '../utils/script-loader';

// Integration tests should use real implementations but controlled environments
describe('Integration Tests', () => {
  let originalWindow: any;
  let mockScript: HTMLScriptElement;
  let appendChildSpy: jest.SpyInstance;
  let createElementSpy: jest.SpyInstance;

  beforeEach(() => {
    // Reset DOM and window state
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    
    // Store original window
    originalWindow = { ...window };
    
    // Reset script state
    resetScriptState();
    
    // Mock script creation and loading
    mockScript = document.createElement('script') as HTMLScriptElement;
    createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue(mockScript);
    appendChildSpy = jest.spyOn(document.head, 'appendChild').mockImplementation((element) => {
      // Simulate successful script loading
      setTimeout(() => {
        window.hbspt = {
          create: jest.fn((options) => {
            // Simulate successful form creation
            const targetElement = document.querySelector(options.target);
            if (targetElement) {
              targetElement.innerHTML = '<form>Mocked HubSpot Form</form>';
            }
          }),
        };
        
        if (mockScript.onload) {
          (mockScript.onload as any)();
        }
      }, 50);
      return element;
    });

    // Clear timers
    jest.clearAllTimers();
  });

  afterEach(() => {
    // Restore window
    Object.assign(window, originalWindow);
    
    // Clean up spies
    createElementSpy.mockRestore();
    appendChildSpy.mockRestore();
    
    // Reset script state
    resetScriptState();
    
    // Clear timers
    jest.clearAllTimers();
  });

  describe('Full Form Lifecycle', () => {
    it('should complete full form loading cycle from script load to form creation', async () => {
      const onFormReady = jest.fn();
      const onFormSubmitted = jest.fn();

      render(
        <HubSpotForm
          portalId="12345"
          formId="contact-form"
          onFormReady={onFormReady}
          onFormSubmitted={onFormSubmitted}
        />
      );

      // Initial loading state
      expect(screen.getByText('Loading form...')).toBeInTheDocument();

      // Wait for script to load and form to be created
      await waitFor(
        () => {
          expect(window.hbspt).toBeDefined();
          expect(window.hbspt.create).toHaveBeenCalled();
        },
        { timeout: 5000 }
      );

      // Verify form creation parameters
      expect(window.hbspt.create).toHaveBeenCalledWith(
        expect.objectContaining({
          portalId: '12345',
          formId: 'contact-form',
          target: expect.stringMatching(/^#hubspot-form-12345-contact-form/),
          onFormReady: onFormReady,
          onFormSubmitted: onFormSubmitted,
        })
      );

      // Loading should be complete
      await waitFor(() => {
        expect(screen.queryByText('Loading form...')).not.toBeInTheDocument();
      });

      // Simulate form ready callback
      const createCall = (window.hbspt.create as jest.Mock).mock.calls[0][0];
      const mockFormElement = document.createElement('form');
      act(() => {
        if (createCall.onFormReady) {
          createCall.onFormReady(mockFormElement, {
            portalId: '12345',
            formId: 'contact-form',
            target: '#hubspot-form-12345-contact-form',
          });
        }
      });

      expect(onFormReady).toHaveBeenCalledWith(
        mockFormElement,
        expect.objectContaining({
          portalId: '12345',
          formId: 'contact-form',
        })
      );
    });

    it('should handle complete error recovery cycle', async () => {
      // First, simulate a script loading error
      appendChildSpy.mockImplementation((element) => {
        setTimeout(() => {
          if (mockScript.onerror) {
            (mockScript.onerror as any)();
          }
        }, 50);
        return element;
      });

      const { rerender } = render(
        <HubSpotForm portalId="12345" formId="contact-form" />
      );

      // Should show error state
      await waitFor(() => {
        expect(screen.getByText('Failed to load form')).toBeInTheDocument();
      });

      // Reset and simulate successful loading
      resetScriptState();
      appendChildSpy.mockImplementation((element) => {
        setTimeout(() => {
          window.hbspt = { create: jest.fn() };
          if (mockScript.onload) {
            (mockScript.onload as any)();
          }
        }, 50);
        return element;
      });

      // Trigger re-render to retry
      rerender(<HubSpotForm portalId="12345" formId="contact-form" />);

      // Should eventually load successfully
      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalled();
        expect(screen.queryByText('Failed to load form')).not.toBeInTheDocument();
      });
    });
  });

  describe('Component Interactions', () => {
    it('should handle multiple HubSpot forms on the same page', async () => {
      render(
        <div>
          <HubSpotForm portalId="123" formId="form1" />
          <HubSpotForm portalId="456" formId="form2" />
          <HubSpotForm portalId="789" formId="form3" />
        </div>
      );

      // All should show loading initially
      expect(screen.getAllByText('Loading form...')).toHaveLength(3);

      // Wait for script to load (should only happen once)
      await waitFor(() => {
        expect(window.hbspt).toBeDefined();
      });

      // All forms should be created
      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalledTimes(3);
      });

      // Verify each form was created with correct parameters
      const createCalls = (window.hbspt.create as jest.Mock).mock.calls;
      expect(createCalls[0][0]).toEqual(
        expect.objectContaining({ portalId: '123', formId: 'form1' })
      );
      expect(createCalls[1][0]).toEqual(
        expect.objectContaining({ portalId: '456', formId: 'form2' })
      );
      expect(createCalls[2][0]).toEqual(
        expect.objectContaining({ portalId: '789', formId: 'form3' })
      );

      // Script should only be loaded once
      expect(createElementSpy).toHaveBeenCalledTimes(1);
      expect(appendChildSpy).toHaveBeenCalledTimes(1);
    });

    it('should handle mixing different component types', async () => {
      render(
        <div>
          <HubSpotForm portalId="123" formId="standard-form" />
          <HubSpotFormNextJS portalId="456" formId="nextjs-form" preloadScript={true} />
          <HubSpotFormServer portalId="789" formId="server-form" />
        </div>
      );

      // Standard and NextJS forms should show loading
      expect(screen.getAllByText('Loading form...')).toHaveLength(2);
      
      // Server form should show its fallback
      expect(screen.getByText('Form ID: server-form')).toBeInTheDocument();

      // Wait for forms to load
      await waitFor(() => {
        expect(window.hbspt?.create).toHaveBeenCalledTimes(2);
      });

      // Verify correct forms were created (server form is just a placeholder)
      const createCalls = (window.hbspt.create as jest.Mock).mock.calls;
      expect(createCalls.some(call => call[0].formId === 'standard-form')).toBe(true);
      expect(createCalls.some(call => call[0].formId === 'nextjs-form')).toBe(true);
    });

    it('should handle form reload functionality', async () => {
      let hookResult: any;
      
      function TestComponent() {
        hookResult = useHubSpotForm({
          portalId: '123',
          formId: 'test-form',
        });
        
        return (
          <div ref={hookResult.formRef}>
            {hookResult.isLoading && <div>Hook Loading...</div>}
            {hookResult.hasError && <div>Hook Error</div>}
            <button onClick={hookResult.reload}>Reload</button>
          </div>
        );
      }

      render(<TestComponent />);

      // Initial loading
      expect(screen.getByText('Hook Loading...')).toBeInTheDocument();

      // Wait for initial load to complete
      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalledTimes(1);
        expect(screen.queryByText('Hook Loading...')).not.toBeInTheDocument();
      });

      // Reset mock and trigger reload
      (window.hbspt.create as jest.Mock).mockClear();
      
      act(() => {
        screen.getByText('Reload').click();
      });

      // Should load again
      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('Real-world Usage Scenarios', () => {
    it('should handle form with all callback types', async () => {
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

      render(
        <HubSpotForm
          portalId="12345"
          formId="contact-form"
          {...callbacks}
        />
      );

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalled();
      });

      const createCall = (window.hbspt.create as jest.Mock).mock.calls[0][0];

      // Simulate various form events
      const mockFormElement = document.createElement('form');
      const mockSubmissionData = {
        submittedAt: '2023-01-01T00:00:00Z',
        values: { email: 'test@example.com' },
        pageTitle: 'Test Page',
        pageName: 'test-page',
      };
      const mockValidationData = {
        message: 'Email is required',
        errors: [{ message: 'Email is required', errorType: 'REQUIRED' }],
      };

      const context = {
        portalId: '12345',
        formId: 'contact-form',
        target: expect.stringMatching(/^#hubspot-form-/),
      };

      act(() => {
        // Simulate form lifecycle events
        if (createCall.onBeforeFormInit) {
          createCall.onBeforeFormInit(context);
        }
        if (createCall.onFormReady) {
          createCall.onFormReady(mockFormElement, context);
        }
        if (createCall.onBeforeValidation) {
          createCall.onBeforeValidation(mockFormElement, context);
        }
        if (createCall.onValidationMessage) {
          createCall.onValidationMessage(mockValidationData, context);
        }
        if (createCall.onFormSubmit) {
          createCall.onFormSubmit(mockFormElement, context);
        }
        if (createCall.onFormSubmitted) {
          createCall.onFormSubmitted(mockSubmissionData, context);
        }
      });

      // Verify all callbacks were called
      expect(callbacks.onBeforeFormInit).toHaveBeenCalledWith(context);
      expect(callbacks.onFormReady).toHaveBeenCalledWith(mockFormElement, context);
      expect(callbacks.onBeforeValidation).toHaveBeenCalledWith(mockFormElement, context);
      expect(callbacks.onValidationMessage).toHaveBeenCalledWith(mockValidationData, context);
      expect(callbacks.onFormSubmit).toHaveBeenCalledWith(mockFormElement, context);
      expect(callbacks.onFormSubmitted).toHaveBeenCalledWith(mockSubmissionData, context);
    });

    it('should handle complex form configuration', async () => {
      const complexOptions = {
        redirectUrl: 'https://example.com/thank-you',
        inlineMessage: 'Thank you for your submission!',
        cssClass: 'custom-form-class',
        submitButtonClass: 'custom-submit-btn',
        locale: 'es',
        translations: {
          es: { submit: 'Enviar' },
        },
        manuallyBlockedEmailDomain: ['spam.com'],
        createNewCompany: true,
      };

      const customStyle = {
        backgroundColor: '#f5f5f5',
        padding: '20px',
        borderRadius: '8px',
      };

      render(
        <HubSpotForm
          portalId="12345"
          formId="complex-form"
          options={complexOptions}
          style={customStyle}
          className="wrapper-class"
        />
      );

      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalledWith(
          expect.objectContaining({
            ...complexOptions,
            portalId: '12345',
            formId: 'complex-form',
          })
        );
      });

      const formContainer = screen.getByRole('generic', { hidden: true });
      expect(formContainer).toHaveClass('wrapper-class');
      expect(formContainer).toHaveStyle(customStyle);
    });

    it('should handle NextJS SSR to client transition', async () => {
      let isClient = false;
      
      // Mock useState behavior
      const mockUseState = jest.fn()
        .mockReturnValueOnce([false, jest.fn()]) // initial SSR state
        .mockReturnValueOnce([true, jest.fn()]); // after client hydration

      jest.spyOn(React, 'useState').mockImplementation(mockUseState);
      jest.spyOn(React, 'useEffect').mockImplementation((effect, deps) => {
        if (deps && deps.length === 0) {
          // Simulate hydration
          setTimeout(() => {
            isClient = true;
            effect();
          }, 100);
        }
        return jest.requireActual('react').useEffect(effect, deps);
      });

      const { rerender } = render(
        <HubSpotFormNextJS 
          portalId="12345" 
          formId="nextjs-form" 
          preloadScript={true}
        />
      );

      // Initially should show SSR state
      expect(screen.getByText('Loading form...')).toBeInTheDocument();

      // After hydration, should show actual form
      await waitFor(() => {
        rerender(
          <HubSpotFormNextJS 
            portalId="12345" 
            formId="nextjs-form" 
            preloadScript={true}
          />
        );
      });

      // Should eventually create the form
      await waitFor(() => {
        expect(window.hbspt?.create).toHaveBeenCalled();
      });

      // Clean up mocks
      (React.useState as jest.Mock).mockRestore();
      (React.useEffect as jest.Mock).mockRestore();
    });

    it('should handle timeout and retry scenarios', async () => {
      // First attempt - simulate timeout
      appendChildSpy.mockImplementationOnce((element) => {
        // Don't trigger onload, simulating timeout
        return element;
      });

      const { rerender } = render(
        <HubSpotForm 
          portalId="12345" 
          formId="timeout-form" 
          loadingTimeout={100}
        />
      );

      // Should show loading initially
      expect(screen.getByText('Loading form...')).toBeInTheDocument();

      // Wait for timeout (should show error)
      await waitFor(
        () => {
          expect(screen.getByText('Failed to load form')).toBeInTheDocument();
        },
        { timeout: 2000 }
      );

      // Reset and retry with successful loading
      resetScriptState();
      appendChildSpy.mockImplementation((element) => {
        setTimeout(() => {
          window.hbspt = { create: jest.fn() };
          if (mockScript.onload) {
            (mockScript.onload as any)();
          }
        }, 50);
        return element;
      });

      rerender(
        <HubSpotForm 
          portalId="12345" 
          formId="retry-form" 
          loadingTimeout={5000}
        />
      );

      // Should eventually succeed
      await waitFor(() => {
        expect(window.hbspt.create).toHaveBeenCalled();
        expect(screen.queryByText('Failed to load form')).not.toBeInTheDocument();
      });
    });
  });

  describe('Performance and Memory Scenarios', () => {
    it('should handle rapid mount/unmount cycles', async () => {
      const TestComponent = ({ shouldRender }: { shouldRender: boolean }) => {
        return shouldRender ? (
          <HubSpotForm portalId="12345" formId="mount-test" />
        ) : null;
      };

      const { rerender } = render(<TestComponent shouldRender={true} />);

      // Mount
      expect(screen.getByText('Loading form...')).toBeInTheDocument();

      // Unmount quickly
      rerender(<TestComponent shouldRender={false} />);
      expect(screen.queryByText('Loading form...')).not.toBeInTheDocument();

      // Mount again
      rerender(<TestComponent shouldRender={true} />);
      expect(screen.getByText('Loading form...')).toBeInTheDocument();

      // Wait for script to load
      await waitFor(() => {
        expect(window.hbspt?.create).toHaveBeenCalled();
      });

      // Should handle this gracefully without errors
      expect(() => {
        rerender(<TestComponent shouldRender={false} />);
      }).not.toThrow();
    });

    it('should handle concurrent form loading', async () => {
      const forms = [
        { portalId: '123', formId: 'form1' },
        { portalId: '456', formId: 'form2' },
        { portalId: '789', formId: 'form3' },
        { portalId: '101', formId: 'form4' },
        { portalId: '112', formId: 'form5' },
      ];

      render(
        <div>
          {forms.map((form, index) => (
            <HubSpotForm
              key={index}
              portalId={form.portalId}
              formId={form.formId}
            />
          ))}
        </div>
      );

      // All should start loading
      expect(screen.getAllByText('Loading form...')).toHaveLength(5);

      // Wait for all forms to be created
      await waitFor(
        () => {
          expect(window.hbspt.create).toHaveBeenCalledTimes(5);
        },
        { timeout: 10000 }
      );

      // Verify all forms were created correctly
      const createCalls = (window.hbspt.create as jest.Mock).mock.calls;
      forms.forEach((form, index) => {
        expect(createCalls[index][0]).toEqual(
          expect.objectContaining(form)
        );
      });

      // Script should still only be loaded once
      expect(createElementSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Boundary Integration', () => {
    it('should work with error boundaries', async () => {
      class ErrorBoundary extends React.Component<
        { children: React.ReactNode },
        { hasError: boolean }
      > {
        constructor(props: { children: React.ReactNode }) {
          super(props);
          this.state = { hasError: false };
        }

        static getDerivedStateFromError() {
          return { hasError: true };
        }

        render() {
          if (this.state.hasError) {
            return <div>Error boundary caught error</div>;
          }
          return this.props.children;
        }
      }

      // Mock a component that throws an error
      const ThrowingComponent = () => {
        throw new Error('Test error');
      };

      const TestWithBoundary = ({ shouldThrow }: { shouldThrow: boolean }) => (
        <ErrorBoundary>
          {shouldThrow ? (
            <ThrowingComponent />
          ) : (
            <HubSpotForm portalId="12345" formId="boundary-test" />
          )}
        </ErrorBoundary>
      );

      const { rerender } = render(<TestWithBoundary shouldThrow={false} />);

      // Normal form should work
      expect(screen.getByText('Loading form...')).toBeInTheDocument();

      await waitFor(() => {
        expect(window.hbspt?.create).toHaveBeenCalled();
      });

      // Switch to throwing component
      rerender(<TestWithBoundary shouldThrow={true} />);
      
      expect(screen.getByText('Error boundary caught error')).toBeInTheDocument();

      // Switch back to form
      rerender(<TestWithBoundary shouldThrow={false} />);
      
      expect(screen.getByText('Loading form...')).toBeInTheDocument();
    });
  });
});