import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { HubSpotFormNextJS } from './HubSpotFormNextJS';

// Mock the main HubSpotForm component
jest.mock('../components/HubSpotForm', () => ({
  HubSpotForm: React.forwardRef<HTMLDivElement, any>(
    ({ portalId, formId, loading, ...props }, ref) => (
      <div
        ref={ref}
        data-testid="mocked-hubspot-form"
        data-portal-id={portalId}
        data-form-id={formId}
        {...props}
      >
        {loading || 'Mocked HubSpot Form'}
      </div>
    )
  ),
}));

// Mock useEffect for better control in tests
const mockUseEffect = jest.fn();
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useEffect: mockUseEffect,
}));

describe('HubSpotFormNextJS', () => {
  const defaultProps = {
    portalId: '12345',
    formId: 'test-form',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseEffect.mockImplementation(jest.requireActual('react').useEffect);
    
    // Clean up DOM
    document.head.innerHTML = '';
    
    // Reset window
    Object.defineProperty(window, 'location', {
      value: { href: 'http://localhost' },
      writable: true,
    });
  });

  describe('server-side rendering', () => {
    it('should render SSR-safe loading state initially', () => {
      // Mock SSR environment by simulating initial render
      let isClient = false;
      mockUseEffect.mockImplementation((effect, deps) => {
        if (deps && deps.length === 0) {
          // This is the effect that sets isClient to true
          // Don't run it to simulate SSR
          return;
        }
        return jest.requireActual('react').useEffect(effect, deps);
      });

      const { container } = render(<HubSpotFormNextJS {...defaultProps} />);

      // Should render the SSR loading state
      expect(screen.getByText('Loading form...')).toBeInTheDocument();
      
      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveAttribute('data-hubspot-form', '12345-test-form');
      expect(formContainer).toHaveAttribute('data-ssr', 'true');
      expect(formContainer).not.toHaveAttribute('data-testid', 'mocked-hubspot-form');
    });

    it('should render custom loading component during SSR', () => {
      mockUseEffect.mockImplementation((effect, deps) => {
        if (deps && deps.length === 0) {
          return;
        }
        return jest.requireActual('react').useEffect(effect, deps);
      });

      const customLoading = <div data-testid="custom-ssr-loading">Custom SSR Loading...</div>;
      
      render(<HubSpotFormNextJS {...defaultProps} loading={customLoading} />);

      expect(screen.getByTestId('custom-ssr-loading')).toBeInTheDocument();
      expect(screen.getByText('Custom SSR Loading...')).toBeInTheDocument();
    });

    it('should apply style and className during SSR', () => {
      mockUseEffect.mockImplementation((effect, deps) => {
        if (deps && deps.length === 0) {
          return;
        }
        return jest.requireActual('react').useEffect(effect, deps);
      });

      const { container } = render(
        <HubSpotFormNextJS 
          {...defaultProps} 
          style={{ backgroundColor: 'red' }}
          className="custom-ssr-class"
        />
      );

      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveClass('custom-ssr-class');
      expect(formContainer).toHaveStyle({ backgroundColor: 'red' });
    });
  });

  describe('client-side hydration', () => {
    it('should render actual HubSpot form after hydration', async () => {
      render(<HubSpotFormNextJS {...defaultProps} />);

      // Wait for client-side hydration to complete
      await waitFor(() => {
        expect(screen.getByTestId('mocked-hubspot-form')).toBeInTheDocument();
      });

      const hubspotForm = screen.getByTestId('mocked-hubspot-form');
      expect(hubspotForm).toHaveAttribute('data-portal-id', '12345');
      expect(hubspotForm).toHaveAttribute('data-form-id', 'test-form');
    });

    it('should pass all props to HubSpot form after hydration', async () => {
      const options = { redirectUrl: 'https://example.com' };
      const onFormSubmitted = jest.fn();
      
      render(
        <HubSpotFormNextJS 
          {...defaultProps}
          options={options}
          onFormSubmitted={onFormSubmitted}
          className="test-class"
          style={{ color: 'blue' }}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('mocked-hubspot-form')).toBeInTheDocument();
      });

      const hubspotForm = screen.getByTestId('mocked-hubspot-form');
      expect(hubspotForm).toHaveClass('test-class');
      expect(hubspotForm).toHaveStyle({ color: 'blue' });
    });

    it('should forward ref to HubSpot form after hydration', async () => {
      const ref = React.createRef<HTMLDivElement>();
      
      render(<HubSpotFormNextJS {...defaultProps} ref={ref} />);

      await waitFor(() => {
        expect(screen.getByTestId('mocked-hubspot-form')).toBeInTheDocument();
      });

      expect(ref.current).toBeInstanceOf(HTMLDivElement);
      expect(ref.current).toBe(screen.getByTestId('mocked-hubspot-form'));
    });
  });

  describe('script preloading', () => {
    it('should preload script when preloadScript is true', async () => {
      const appendChildSpy = jest.spyOn(document.head, 'appendChild');
      const removeChildSpy = jest.spyOn(document.head, 'removeChild').mockImplementation(() => null as any);
      
      render(<HubSpotFormNextJS {...defaultProps} preloadScript={true} />);

      await waitFor(() => {
        const preloadCall = appendChildSpy.mock.calls.find(call => {
          const element = call[0] as HTMLLinkElement;
          return element.tagName === 'LINK' && 
                 element.rel === 'preload' && 
                 element.as === 'script' &&
                 element.href === 'https://js.hsforms.net/forms/embed/v2.js';
        });
        expect(preloadCall).toBeDefined();
      });

      appendChildSpy.mockRestore();
      removeChildSpy.mockRestore();
    });

    it('should not preload script when preloadScript is false', async () => {
      const appendChildSpy = jest.spyOn(document.head, 'appendChild');
      
      render(<HubSpotFormNextJS {...defaultProps} preloadScript={false} />);

      // Wait a bit to ensure no preload happens
      await new Promise(resolve => setTimeout(resolve, 100));

      const preloadCall = appendChildSpy.mock.calls.find(call => {
        const element = call[0] as HTMLLinkElement;
        return element.tagName === 'LINK' && element.rel === 'preload';
      });
      
      expect(preloadCall).toBeUndefined();

      appendChildSpy.mockRestore();
    });

    it('should set high priority when priority is true', async () => {
      const appendChildSpy = jest.spyOn(document.head, 'appendChild');
      const removeChildSpy = jest.spyOn(document.head, 'removeChild').mockImplementation(() => null as any);
      
      render(<HubSpotFormNextJS {...defaultProps} preloadScript={true} priority={true} />);

      await waitFor(() => {
        const preloadCall = appendChildSpy.mock.calls.find(call => {
          const element = call[0] as HTMLLinkElement;
          return element.tagName === 'LINK' && element.rel === 'preload';
        });
        expect(preloadCall).toBeDefined();
        
        const linkElement = preloadCall[0] as HTMLLinkElement;
        expect(linkElement.fetchPriority).toBe('high');
      });

      appendChildSpy.mockRestore();
      removeChildSpy.mockRestore();
    });

    it('should not set high priority when priority is false', async () => {
      const appendChildSpy = jest.spyOn(document.head, 'appendChild');
      const removeChildSpy = jest.spyOn(document.head, 'removeChild').mockImplementation(() => null as any);
      
      render(<HubSpotFormNextJS {...defaultProps} preloadScript={true} priority={false} />);

      await waitFor(() => {
        const preloadCall = appendChildSpy.mock.calls.find(call => {
          const element = call[0] as HTMLLinkElement;
          return element.tagName === 'LINK' && element.rel === 'preload';
        });
        expect(preloadCall).toBeDefined();
        
        const linkElement = preloadCall[0] as HTMLLinkElement;
        expect(linkElement.fetchPriority).toBeUndefined();
      });

      appendChildSpy.mockRestore();
      removeChildSpy.mockRestore();
    });

    it('should clean up preload link on unmount', async () => {
      const appendChildSpy = jest.spyOn(document.head, 'appendChild');
      const removeChildSpy = jest.spyOn(document.head, 'removeChild').mockImplementation(() => null as any);
      
      const { unmount } = render(<HubSpotFormNextJS {...defaultProps} preloadScript={true} />);

      let preloadElement: HTMLLinkElement | null = null;
      
      await waitFor(() => {
        const preloadCall = appendChildSpy.mock.calls.find(call => {
          const element = call[0] as HTMLLinkElement;
          return element.tagName === 'LINK' && element.rel === 'preload';
        });
        expect(preloadCall).toBeDefined();
        preloadElement = preloadCall[0] as HTMLLinkElement;
      });

      unmount();

      expect(removeChildSpy).toHaveBeenCalledWith(preloadElement);

      appendChildSpy.mockRestore();
      removeChildSpy.mockRestore();
    });

    it('should only preload when window is available', () => {
      const originalWindow = global.window;
      delete (global as any).window;
      
      const appendChildSpy = jest.spyOn(document.head, 'appendChild');
      
      render(<HubSpotFormNextJS {...defaultProps} preloadScript={true} />);

      expect(appendChildSpy).not.toHaveBeenCalled();

      global.window = originalWindow;
      appendChildSpy.mockRestore();
    });
  });

  describe('display name', () => {
    it('should have correct display name', () => {
      expect(HubSpotFormNextJS.displayName).toBe('HubSpotFormNextJS');
    });
  });

  describe('loading states and transitions', () => {
    it('should transition from SSR loading to actual form', async () => {
      // Start with SSR state
      let isClient = false;
      let setIsClient: (value: boolean) => void = () => {};
      
      mockUseEffect.mockImplementation((effect, deps) => {
        if (deps && deps.length === 0) {
          // Simulate the useEffect that sets isClient
          setIsClient = () => {
            isClient = true;
          };
          return;
        }
        return jest.requireActual('react').useEffect(effect, deps);
      });

      const { rerender } = render(<HubSpotFormNextJS {...defaultProps} />);

      // Initially should show SSR loading
      expect(screen.getByText('Loading form...')).toBeInTheDocument();
      expect(screen.queryByTestId('mocked-hubspot-form')).not.toBeInTheDocument();

      // Simulate client hydration
      mockUseEffect.mockImplementation(jest.requireActual('react').useEffect);
      rerender(<HubSpotFormNextJS {...defaultProps} />);

      // Should now show the actual form
      await waitFor(() => {
        expect(screen.getByTestId('mocked-hubspot-form')).toBeInTheDocument();
      });
      expect(screen.queryByText('Loading form...')).not.toBeInTheDocument();
    });

    it('should pass custom loading to both SSR and client components', async () => {
      const customLoading = <div data-testid="custom-loading">Custom Loading</div>;
      
      // Mock SSR environment first
      mockUseEffect.mockImplementation((effect, deps) => {
        if (deps && deps.length === 0) {
          return;
        }
        return jest.requireActual('react').useEffect(effect, deps);
      });

      const { rerender } = render(
        <HubSpotFormNextJS {...defaultProps} loading={customLoading} />
      );

      // Should show custom loading during SSR
      expect(screen.getByTestId('custom-loading')).toBeInTheDocument();

      // Switch to client mode
      mockUseEffect.mockImplementation(jest.requireActual('react').useEffect);
      rerender(<HubSpotFormNextJS {...defaultProps} loading={customLoading} />);

      await waitFor(() => {
        expect(screen.getByTestId('mocked-hubspot-form')).toBeInTheDocument();
      });

      // The mocked component should receive the custom loading
      expect(screen.getByTestId('custom-loading')).toBeInTheDocument();
    });
  });

  describe('error handling', () => {
    it('should handle preload script errors gracefully', async () => {
      // Mock document.head.appendChild to throw an error
      const originalAppendChild = document.head.appendChild;
      const appendChildSpy = jest.spyOn(document.head, 'appendChild').mockImplementation((node) => {
        if ((node as HTMLLinkElement).rel === 'preload') {
          throw new Error('Failed to append preload link');
        }
        return originalAppendChild.call(document.head, node);
      });

      // Should not crash the component
      expect(() => {
        render(<HubSpotFormNextJS {...defaultProps} preloadScript={true} />);
      }).not.toThrow();

      appendChildSpy.mockRestore();
    });

    it('should handle missing document.head gracefully', () => {
      const originalHead = document.head;
      delete (document as any).head;

      // Should not crash
      expect(() => {
        render(<HubSpotFormNextJS {...defaultProps} preloadScript={true} />);
      }).not.toThrow();

      // Restore head
      (document as any).head = originalHead;
    });
  });

  describe('props forwarding', () => {
    it('should forward all HubSpot form props', async () => {
      const props = {
        portalId: '67890',
        formId: 'another-form',
        loadingTimeout: 15000,
        options: { cssClass: 'custom-class' },
        onFormReady: jest.fn(),
        onFormSubmitted: jest.fn(),
        className: 'wrapper-class',
        style: { margin: '10px' },
        'data-custom': 'custom-value',
      };

      render(<HubSpotFormNextJS {...props} />);

      await waitFor(() => {
        expect(screen.getByTestId('mocked-hubspot-form')).toBeInTheDocument();
      });

      const hubspotForm = screen.getByTestId('mocked-hubspot-form');
      expect(hubspotForm).toHaveAttribute('data-portal-id', '67890');
      expect(hubspotForm).toHaveAttribute('data-form-id', 'another-form');
      expect(hubspotForm).toHaveAttribute('data-custom', 'custom-value');
      expect(hubspotForm).toHaveClass('wrapper-class');
      expect(hubspotForm).toHaveStyle({ margin: '10px' });
    });

    it('should not forward NextJS specific props to HubSpot form', async () => {
      render(
        <HubSpotFormNextJS 
          {...defaultProps}
          preloadScript={true}
          priority={true}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('mocked-hubspot-form')).toBeInTheDocument();
      });

      const hubspotForm = screen.getByTestId('mocked-hubspot-form');
      expect(hubspotForm).not.toHaveAttribute('preloadScript');
      expect(hubspotForm).not.toHaveAttribute('priority');
    });
  });

  describe('multiple instances', () => {
    it('should handle multiple instances with different preload settings', async () => {
      const appendChildSpy = jest.spyOn(document.head, 'appendChild');
      const removeChildSpy = jest.spyOn(document.head, 'removeChild').mockImplementation(() => null as any);
      
      render(
        <div>
          <HubSpotFormNextJS portalId="123" formId="form1" preloadScript={true} />
          <HubSpotFormNextJS portalId="456" formId="form2" preloadScript={false} />
          <HubSpotFormNextJS portalId="789" formId="form3" preloadScript={true} priority={true} />
        </div>
      );

      await waitFor(() => {
        const preloadCalls = appendChildSpy.mock.calls.filter(call => {
          const element = call[0] as HTMLLinkElement;
          return element.tagName === 'LINK' && element.rel === 'preload';
        });
        
        // Should have 2 preload links (first and third instance)
        expect(preloadCalls).toHaveLength(2);
        
        // Check priority setting
        const priorityLink = preloadCalls.find(call => {
          const element = call[0] as HTMLLinkElement;
          return element.fetchPriority === 'high';
        });
        expect(priorityLink).toBeDefined();
      });

      appendChildSpy.mockRestore();
      removeChildSpy.mockRestore();
    });
  });
});