import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthProvider } from '../contexts/AuthContext';
import WebAuthnDemo from '../pages/WebAuthnDemo';
import '@testing-library/jest-dom';

// Mock WebAuthn API
const mockStartRegistration = jest.fn();
const mockStartAuthentication = jest.fn();

jest.mock('@simplewebauthn/browser', () => ({
  startRegistration: () => mockStartRegistration(),
  startAuthentication: () => mockStartAuthentication()
}));

// Mock fetch
global.fetch = jest.fn();

describe('WebAuthn Integration', () => {
  beforeEach(() => {
    mockStartRegistration.mockClear();
    mockStartAuthentication.mockClear();
    fetch.mockClear();
  });

  test('renders demo page', () => {
    render(
      <AuthProvider>
        <WebAuthnDemo />
      </AuthProvider>
    );
    expect(screen.getByText('Demo WebAuthn/Passkey')).toBeInTheDocument();
  });

  test('handles registration', async () => {
    const mockResponse = {
      success: true,
      user: {
        email: 'test@example.com',
        fullname: 'Test User'
      }
    };

    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ options: {} })
      })
    ).mockImplementationOnce(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      })
    );

    mockStartRegistration.mockResolvedValueOnce({});

    render(
      <AuthProvider>
        <WebAuthnDemo />
      </AuthProvider>
    );

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'test@example.com' }
    });
    fireEvent.change(screen.getByLabelText('Họ tên'), {
      target: { value: 'Test User' }
    });

    fireEvent.click(screen.getByText('Đăng ký'));

    await waitFor(() => {
      expect(screen.getByText('Đăng ký thành công!')).toBeInTheDocument();
    });
  });

  test('handles login', async () => {
    const mockResponse = {
      success: true,
      user: {
        email: 'test@example.com',
        fullname: 'Test User'
      }
    };

    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ options: {} })
      })
    ).mockImplementationOnce(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      })
    );

    mockStartAuthentication.mockResolvedValueOnce({});

    render(
      <AuthProvider>
        <WebAuthnDemo />
      </AuthProvider>
    );

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'test@example.com' }
    });

    fireEvent.click(screen.getByText('Đăng nhập'));

    await waitFor(() => {
      expect(screen.getByText('Đăng nhập thành công!')).toBeInTheDocument();
    });
  });

  test('handles registration error', async () => {
    fetch.mockImplementationOnce(() => 
      Promise.resolve({
        ok: false,
        json: () => Promise.resolve({ error: 'Registration failed' })
      })
    );

    render(
      <AuthProvider>
        <WebAuthnDemo />
      </AuthProvider>
    );

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'test@example.com' }
    });
    fireEvent.change(screen.getByLabelText('Họ tên'), {
      target: { value: 'Test User' }
    });

    fireEvent.click(screen.getByText('Đăng ký'));

    await waitFor(() => {
      expect(screen.getByText('Registration failed')).toBeInTheDocument();
    });
  });
}); 