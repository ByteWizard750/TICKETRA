import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError } from '../../lib/api/errors';
import { clearToken, getToken, setToken } from '../../lib/api/tokenStore';
import { fixtureAdmin, fixtureAuthResponse, fixtureUser } from '../../test/fixtures';

const mockRegister = vi.fn();
const mockLogin = vi.fn();
const mockGetMe = vi.fn();

vi.mock('../../lib/api/auth', () => ({
  register: (...args: unknown[]) => mockRegister(...args),
  login: (...args: unknown[]) => mockLogin(...args),
  getMe: (...args: unknown[]) => mockGetMe(...args),
}));

import { RootLayout } from '../../app/RootLayout';
import { NotFound } from '../../components/NotFound';
import { AuthProvider } from './AuthProvider';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';
import { RequireAdmin } from './RequireAdmin';
import { RequireAuth } from './RequireAuth';

function renderAuthApp(initialEntry = '/') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AuthProvider>
          <Routes>
            <Route element={<RootLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route element={<RequireAuth />}>
                <Route path="/" element={<h1>Browse Programme</h1>} />
                <Route path="/bookings" element={<h1>My Bookings Page</h1>} />
                <Route element={<RequireAdmin />}>
                  <Route path="/admin" element={<h1>Admin Ledger</h1>} />
                </Route>
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Authentication & Shell (M6.3)', () => {
  beforeEach(() => {
    clearToken();
    mockRegister.mockReset();
    mockLogin.mockReset();
    mockGetMe.mockReset();
  });

  afterEach(() => {
    clearToken();
  });

  it('redirects signed-out user to /login with returnTo and returns after login', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce(fixtureAuthResponse);

    renderAuthApp('/bookings');

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password123!');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'My Bookings Page' })).toBeInTheDocument();
    expect(getToken()).toBe(fixtureAuthResponse.accessToken);
  });

  it('shows one generic sentence on INVALID_CREDENTIALS without leaking which field failed', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValueOnce(
      new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password', 'req-1'),
    );

    renderAuthApp('/login');

    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText("That email and password don't match.")).toBeInTheDocument();
  });

  it('registers, stores token directly without second login call, and maps EMAIL_ALREADY_EXISTS to Email field', async () => {
    const user = userEvent.setup();
    mockRegister
      .mockRejectedValueOnce(new ApiError(409, 'EMAIL_ALREADY_EXISTS', 'Exists', 'req-2'))
      .mockResolvedValueOnce(fixtureAuthResponse);

    renderAuthApp('/register');

    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Name'), 'Asha');
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password123!');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText(/already registered/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('heading', { name: 'Browse Programme' })).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
    expect(getToken()).toBe(fixtureAuthResponse.accessToken);
  });

  it('restores session on boot via getMe, clears on 401, and preserves token on NetworkError with Retry', async () => {
    const user = userEvent.setup();
    setToken('stored-jwt');
    mockGetMe.mockRejectedValueOnce(new NetworkError()).mockResolvedValueOnce(fixtureUser);

    renderAuthApp('/');

    expect(await screen.findByText(/Can't reach the server/i)).toBeInTheDocument();
    expect(getToken()).toBe('stored-jwt');

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { name: 'Browse Programme' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
    expect(screen.getByText(/Times shown in .* · Prices in INR/i)).toBeInTheDocument();

    // Verify 401 on boot clears token
    clearToken();
    setToken('bad-jwt');
    mockGetMe.mockRejectedValueOnce(new ApiError(401, 'INVALID_TOKEN', 'Expired', 'req-3'));
    renderAuthApp('/');
    await waitFor(() => expect(getToken()).toBeNull());
  });

  it('blocks USER on /admin with no-access screen and shows Admin nav + Editorial desk strip for ADMIN', async () => {
    setToken('user-jwt');
    mockGetMe.mockResolvedValueOnce(fixtureUser);
    renderAuthApp('/admin');

    expect(await screen.findByText("You don't have access to that page.")).toBeInTheDocument();

    setToken('admin-jwt');
    mockGetMe.mockResolvedValueOnce(fixtureAdmin);
    renderAuthApp('/admin');

    expect(await screen.findByRole('heading', { name: 'Admin Ledger' })).toBeInTheDocument();
    expect(screen.getByText('Editorial desk')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument();
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    renderAuthApp('/login');

    const passwordInput = screen.getByLabelText('Password') as HTMLInputElement;
    const toggle = screen.getByRole('button', { name: 'Show' });
    expect(passwordInput.type).toBe('password');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggle);
    expect(passwordInput.type).toBe('text');
    expect(screen.getByRole('button', { name: 'Hide' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('signs out cleanly and renders NotFound for unknown routes', async () => {
    const user = userEvent.setup();
    setToken('user-jwt');
    mockGetMe.mockResolvedValueOnce(fixtureUser);
    const { unmount } = renderAuthApp('/');
    expect(await screen.findByRole('heading', { name: 'Browse Programme' })).toBeInTheDocument();

    const signOutButtons = screen.getAllByRole('button', { name: 'Sign out' });
    await user.click(signOutButtons[0]);
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(getToken()).toBeNull();
    unmount();

    renderAuthApp('/no-such-page');
    expect(await screen.findByText("This page isn't in the programme.")).toBeInTheDocument();
  });
});
