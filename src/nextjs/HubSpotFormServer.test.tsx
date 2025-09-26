import { render, screen } from '@testing-library/react';
import React from 'react';
import { HubSpotFormServer } from './HubSpotFormServer';

describe('HubSpotFormServer', () => {
  const defaultProps = {
    portalId: '12345',
    formId: 'test-form',
  };

  beforeEach(() => {
    // Clean up DOM
    document.head.innerHTML = '';
  });

  describe('default rendering', () => {
    it('should render with default fallback content', () => {
      const { container } = render(<HubSpotFormServer {...defaultProps} />);

      // Should show default fallback
      expect(screen.getByText('HubSpot Form Loading...')).toBeInTheDocument();
      expect(screen.getByText('📝')).toBeInTheDocument();
      expect(screen.getByText('Form ID: test-form')).toBeInTheDocument();

      // Check container attributes
      const formContainer = container.querySelector('[data-hubspot-form]');
      expect(formContainer).toHaveAttribute('data-hubspot-form', '12345-test-form');
      expect(formContainer).toHaveAttribute('data-server', 'true');
      // suppressHydrationWarning is a React prop, not a DOM attribute
    });

    it('should apply default container style', () => {
      const { container } = render(<HubSpotFormServer {...defaultProps} />);

      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveStyle({ minHeight: '200px' });
    });

    it('should have correct display name', () => {
      expect(HubSpotFormServer.displayName).toBe('HubSpotFormServer');
    });
  });

  describe('custom fallback content', () => {
    it('should render custom fallback content', () => {
      const customFallback = (
        <div data-testid="custom-fallback">
          <h2>Custom Loading State</h2>
          <p>Please wait while we load your form...</p>
        </div>
      );

      render(<HubSpotFormServer {...defaultProps} fallback={customFallback} />);

      expect(screen.getByTestId('custom-fallback')).toBeInTheDocument();
      expect(screen.getByText('Custom Loading State')).toBeInTheDocument();
      expect(screen.getByText('Please wait while we load your form...')).toBeInTheDocument();

      // Should not show default fallback
      expect(screen.queryByText('HubSpot Form Loading...')).not.toBeInTheDocument();
      expect(screen.queryByText('📝')).not.toBeInTheDocument();
    });

    it('should render null fallback', () => {
      const { container } = render(<HubSpotFormServer {...defaultProps} fallback={null} />);

      // Should not render the default fallback
      expect(screen.queryByText('HubSpot Form Loading...')).not.toBeInTheDocument();
      expect(screen.queryByText('📝')).not.toBeInTheDocument();

       // Content should be null but container should still exist
       const formContainer = container.querySelector('[data-hubspot-form]');
       expect(formContainer).toBeInTheDocument();
       expect(formContainer).toBeEmptyDOMElement();
     });

     it('should render string fallback', () => {
      render(<HubSpotFormServer {...defaultProps} fallback="Loading your form..." />);

      expect(screen.getByText('Loading your form...')).toBeInTheDocument();
      expect(screen.queryByText('HubSpot Form Loading...')).not.toBeInTheDocument();
    });

    it('should render complex JSX fallback', () => {
      const complexFallback = (
        <div>
          <div className="spinner" data-testid="spinner" />
          <div className="message">
            <strong>Loading</strong>
            <br />
            <span>Form ID: {defaultProps.formId}</span>
            <br />
            <span>Portal: {defaultProps.portalId}</span>
          </div>
        </div>
      );

      render(<HubSpotFormServer {...defaultProps} fallback={complexFallback} />);

      expect(screen.getByTestId('spinner')).toBeInTheDocument();
      expect(screen.getByText('Loading')).toBeInTheDocument();
      expect(screen.getByText(`Form ID: ${defaultProps.formId}`)).toBeInTheDocument();
      expect(screen.getByText(`Portal: ${defaultProps.portalId}`)).toBeInTheDocument();
    });
  });

  describe('script preloading', () => {
    it('should not preload script by default', () => {
      const { container } = render(<HubSpotFormServer {...defaultProps} />);

      // Check if preload link was added
      const preloadLink = container.querySelector('link[rel="preload"]');
      expect(preloadLink).toBeNull();

      // Also check in document head
      const headPreloadLink = document.head.querySelector('link[rel="preload"]');
      expect(headPreloadLink).toBeNull();
    });

    it('should preload script when preloadScript is true', () => {
      const { container } = render(<HubSpotFormServer {...defaultProps} preloadScript={true} />);

      // Should render preload link as a sibling
      const preloadLink = container.querySelector('link[rel="preload"]');
      expect(preloadLink).toBeInTheDocument();
      expect(preloadLink).toHaveAttribute('as', 'script');
      expect(preloadLink).toHaveAttribute('href', 'https://js.hsforms.net/forms/embed/v2.js');
    });

    it('should not preload script when preloadScript is false', () => {
      const { container } = render(<HubSpotFormServer {...defaultProps} preloadScript={false} />);

      const preloadLink = container.querySelector('link[rel="preload"]');
      expect(preloadLink).toBeNull();
    });
  });

  describe('container styling and props', () => {
    it('should apply custom className', () => {
  const { container: _container } = render(
        <HubSpotFormServer {...defaultProps} className="custom-server-class" />
      );

  const formContainer = _container.firstChild as HTMLElement;
      expect(formContainer).toHaveClass('custom-server-class');
    });

    it('should apply custom styles', () => {
      const customStyle = {
        backgroundColor: 'lightblue',
        padding: '20px',
        border: '2px solid blue',
      };

      const { container } = render(
        <HubSpotFormServer {...defaultProps} style={customStyle} />
      );

      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveStyle(customStyle);
    });

    it('should merge custom styles with default minHeight', () => {
      const customStyle = {
        backgroundColor: 'red',
        padding: '10px',
      };

      const { container } = render(
        <HubSpotFormServer {...defaultProps} style={customStyle} />
      );

      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveStyle({
        ...customStyle,
        minHeight: '200px',
      });
    });

    it('should override default minHeight with custom style', () => {
      const customStyle = {
        minHeight: '100px',
        backgroundColor: 'green',
      };

      const { container } = render(
        <HubSpotFormServer {...defaultProps} style={customStyle} />
      );

      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveStyle({
        minHeight: '100px',
        backgroundColor: 'green',
      });
    });

    it('should forward additional props to container', () => {
      const { container } = render(
        <HubSpotFormServer
          {...defaultProps}
          data-testid="server-form-container"
          aria-label="HubSpot Contact Form"
          role="form"
        />
      );

      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveAttribute('data-testid', 'server-form-container');
      expect(formContainer).toHaveAttribute('aria-label', 'HubSpot Contact Form');
      expect(formContainer).toHaveAttribute('role', 'form');
    });

    it('should set correct data attributes', () => {
      const { container } = render(
        <HubSpotFormServer
          {...defaultProps}
          className="server-form"
          data-testid="server-form-container"
        />
      );

      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveClass('server-form');
      expect(formContainer).toHaveAttribute('data-testid', 'server-form-container');
      expect(formContainer).toHaveAttribute('data-hubspot-form', '12345-test-form');
      expect(formContainer).toHaveAttribute('data-server', 'true');
      // suppressHydrationWarning is a React prop, not a DOM attribute
  });

  describe('different portal and form IDs', () => {
    it('should handle different portalId and formId combinations', () => {
      const testCases = [
        { portalId: '00000', formId: 'contact-form' },
        { portalId: '999999', formId: 'newsletter-signup' },
        { portalId: 'abc123', formId: 'demo-request' },
      ];

      testCases.forEach(({ portalId, formId }) => {
        const { container } = render(
          <HubSpotFormServer portalId={portalId} formId={formId} />
        );

        const formContainer = container.firstChild as HTMLElement;
        expect(formContainer).toHaveAttribute('data-hubspot-form', `${portalId}-${formId}`);

        // Check default fallback shows correct form ID
        expect(screen.getByText(`Form ID: ${formId}`)).toBeInTheDocument();
      });
    });

    it('should update fallback content when props change', () => {
      const { rerender } = render(<HubSpotFormServer portalId="123" formId="form1" />);

      expect(screen.getByText('Form ID: form1')).toBeInTheDocument();

      rerender(<HubSpotFormServer portalId="456" formId="form2" />);

      expect(screen.getByText('Form ID: form2')).toBeInTheDocument();
      expect(screen.queryByText('Form ID: form1')).not.toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('should have accessible default fallback', () => {
      render(<HubSpotFormServer {...defaultProps} />);

      // Default fallback should be readable by screen readers
      const loadingText = screen.getByText('HubSpot Form Loading...');
      expect(loadingText).toBeInTheDocument();

      // Form ID should be visible for context
      const formIdText = screen.getByText('Form ID: test-form');
      expect(formIdText).toBeInTheDocument();
    });

    it('should support custom accessibility attributes', () => {
      const { container } = render(
        <HubSpotFormServer
          {...defaultProps}
          aria-label="Contact form loading"
          aria-describedby="form-description"
          role="region"
        />
      );

      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveAttribute('aria-label', 'Contact form loading');
      expect(formContainer).toHaveAttribute('aria-describedby', 'form-description');
      expect(formContainer).toHaveAttribute('role', 'region');
    });
  });

  describe('React fragment behavior', () => {
    it('should render both preload link and container when preloadScript is true', () => {
      const { container } = render(
        <HubSpotFormServer {...defaultProps} preloadScript={true} />
      );

      // Should have preload link
      const preloadLink = container.querySelector('link[rel="preload"]');
      expect(preloadLink).toBeInTheDocument();

      // Should have form container
      const formContainer = container.querySelector('[data-hubspot-form]');
      expect(formContainer).toBeInTheDocument();

      // Both should be direct children of the wrapper
      expect(container.children).toHaveLength(2);
    });

    it('should render only container when preloadScript is false', () => {
      const { container } = render(
        <HubSpotFormServer {...defaultProps} preloadScript={false} />
      );

      // Should not have preload link
      const preloadLink = container.querySelector('link[rel="preload"]');
      expect(preloadLink).toBeNull();

      // Should have form container
      const formContainer = container.querySelector('[data-hubspot-form]');
      expect(formContainer).toBeInTheDocument();

      // Only container should be present
      expect(container.children).toHaveLength(1);
    });
  });

  describe('default fallback variations', () => {
    it('should display portal and form information in default fallback', () => {
      render(<HubSpotFormServer portalId="portal123" formId="contact-us-form" />);

      expect(screen.getByText('Form ID: contact-us-form')).toBeInTheDocument();

      const formContainer = screen.getByRole('generic', { hidden: true });
      expect(formContainer).toHaveAttribute('data-hubspot-form', 'portal123-contact-us-form');
    });

    it('should have consistent styling in default fallback', () => {
      render(<HubSpotFormServer {...defaultProps} />);

      const fallbackContainer = screen.getByText('HubSpot Form Loading...').parentElement;
      expect(fallbackContainer).toHaveStyle({
        padding: '40px 20px',
        textAlign: 'center',
        border: '2px dashed #e1e5e9',
        borderRadius: '8px',
        backgroundColor: '#f8f9fa',
        color: '#6c757d',
      });
    });
  });

  describe('edge cases', () => {
    it('should handle empty portalId and formId', () => {
      const { container } = render(<HubSpotFormServer portalId="" formId="" />);

      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveAttribute('data-hubspot-form', '-');
      expect(screen.getByText('Form ID:')).toBeInTheDocument();
    });

    it('should handle special characters in IDs', () => {
      const specialProps = {
        portalId: 'portal-123_test',
        formId: 'form.contact@special',
      };

      const { container } = render(<HubSpotFormServer {...specialProps} />);

      const formContainer = container.firstChild as HTMLElement;
      expect(formContainer).toHaveAttribute('data-hubspot-form', 'portal-123_test-form.contact@special');
    });

    it('should handle undefined fallback gracefully', () => {
      const { container } = render(
        <HubSpotFormServer {...defaultProps} fallback={undefined} />
      );

      // Should show default fallback when fallback is undefined
      expect(screen.getByText('HubSpot Form Loading...')).toBeInTheDocument();
    });

    it('should handle boolean fallback values', () => {
      const { container: container1 } = render(
        <HubSpotFormServer {...defaultProps} fallback={false as any} />
      );

      expect(container1.firstChild?.textContent).toBe('');

      const { container: container2 } = render(
        <HubSpotFormServer {...defaultProps} fallback={true as any} />
      );

      expect(container2.firstChild?.textContent).toBe('');
    });
  });

  describe('performance considerations', () => {
    it('should not cause re-renders when props are the same', () => {
      const props = {
        portalId: '12345',
        formId: 'test-form',
        fallback: <div>Loading</div>,
        preloadScript: true,
      };

      const { rerender } = render(<HubSpotFormServer {...props} />);

      // Re-render with same props
      rerender(<HubSpotFormServer {...props} />);

      // Component should handle this gracefully
      expect(screen.getByText('Loading')).toBeInTheDocument();
    });

    it('should handle multiple instances on the same page', () => {
      render(
        <div>
          <HubSpotFormServer portalId="123" formId="form1" preloadScript={true} />
          <HubSpotFormServer portalId="456" formId="form2" preloadScript={false} />
          <HubSpotFormServer portalId="789" formId="form3" preloadScript={true} />
        </div>
      );

      // Should render all forms
      expect(screen.getByText('Form ID: form1')).toBeInTheDocument();
      expect(screen.getByText('Form ID: form2')).toBeInTheDocument();
      expect(screen.getByText('Form ID: form3')).toBeInTheDocument();

      // Should have correct data attributes
      const container = document.body;
      expect(container.querySelector('[data-hubspot-form="123-form1"]')).toBeInTheDocument();
      expect(container.querySelector('[data-hubspot-form="456-form2"]')).toBeInTheDocument();
      expect(container.querySelector('[data-hubspot-form="789-form3"]')).toBeInTheDocument();
    });
  });
});