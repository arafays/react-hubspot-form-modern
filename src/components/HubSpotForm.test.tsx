import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { HubSpotForm } from './HubSpotForm';

// Mock the script loader
jest.mock('../utils/script-loader', () => ({
  loadHubSpotScript: jest.fn(() => Promise.resolve()),
  waitForHubSpot: jest.fn(() => Promise.resolve()),
  isHubSpotScriptLoaded: jest.fn(() => true),
}));

describe('HubSpotForm', () => {
  const defaultProps = {
    portalId: '123456',
    formId: 'test-form-id',
  };

  beforeEach(() => {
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
      <HubSpotForm
        {...defaultProps}
        onFormReady={onFormReady}
        onFormSubmitted={onFormSubmitted}
      />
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
      <HubSpotForm
        {...defaultProps}
        className="custom-class"
        style={{ backgroundColor: 'red' }}
      />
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
});