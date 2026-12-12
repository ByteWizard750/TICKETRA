import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api/errors';
import { clearToken, setToken } from '../../lib/api/tokenStore';
import { fixtureAdmin, fixtureUser } from '../../test/fixtures';

const mockGetAuditLogs = vi.fn();
const mockGetMe = vi.fn();

vi.mock('../../lib/api/audit', () => ({
  getAuditLogs: (...args: unknown[]) => mockGetAuditLogs(...args),
}));

vi.mock('../../lib/api/auth', () => ({
  register: vi.fn(),
  login: vi.fn(),
  getMe: (...args: unknown[]) => mockGetMe(...args),
}));

import { AuthProvider } from '../auth/AuthProvider';
import { RequireAdmin } from '../auth/RequireAdmin';
import { RequireAuth } from '../auth/RequireAuth';
import { AdminLayout } from './AdminLayout';
import { AuditPage } from './AuditPage';

const sampleAuditLog = {
  id: 'aud-1',
  actorId: '00000000-0000-4000-8000-000000000002',
  actorRole: 'ADMIN' as const,
  action: 'EVENT_UPDATED' as const,
  entityType: 'EVENT',
  entityId: '11111111-1111-4111-8111-111111111111',
  beforeState: { name: 'Midnight Ragas', ticketPrice: 1200 },
  afterState: { name: 'Midnight Ragas II', ticketPrice: 1500 },
  metadata: { updatedFields: ['name', 'ticketPrice'] },
  createdAt: '2026-12-12T10:00:00.000Z',
};

function renderAuditApp(initialEntry = '/admin/audit') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AuthProvider>
          <Routes>
            <Route element={<RequireAuth />}>
              <Route element={<RequireAdmin />}>
                <Route element={<AdminLayout />}>
                  <Route path="/admin/audit" element={<AuditPage />} />
                </Route>
              </Route>
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AuditPage (M7.4)', () => {
  beforeEach(() => {
    clearToken();
    mockGetAuditLogs.mockReset();
    mockGetMe.mockReset();
  });

  it('blocks USER accounts from /admin/audit', async () => {
    setToken('user-jwt');
    mockGetMe.mockResolvedValueOnce(fixtureUser);

    renderAuditApp('/admin/audit');
    expect(await screen.findByText("You don't have access to that page.")).toBeInTheDocument();
    expect(mockGetAuditLogs).not.toHaveBeenCalled();
  });

  it('renders audit entries with changed-fields summary and raw JSON details fallback', async () => {
    setToken('admin-jwt');
    mockGetMe.mockResolvedValueOnce(fixtureAdmin);
    mockGetAuditLogs.mockResolvedValueOnce({
      items: [sampleAuditLog],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    renderAuditApp('/admin/audit');

    expect(await screen.findByRole('heading', { name: 'Audit Log' })).toBeInTheDocument();
    expect(await screen.findByText('EVENT_UPDATED')).toBeInTheDocument();
    expect(screen.getByText(/Changed: name, ticketPrice/i)).toBeInTheDocument();
    expect(screen.getByText('Raw JSON')).toBeInTheDocument();
    expect(screen.getByText(/1 entry/i)).toBeInTheDocument();
  });

  it('supports History query params, action filter, UUID validation, and error Retry', async () => {
    const user = userEvent.setup();
    setToken('admin-jwt');
    mockGetMe.mockResolvedValueOnce(fixtureAdmin);
    mockGetAuditLogs
      .mockResolvedValueOnce({
        items: [sampleAuditLog],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      })
      .mockRejectedValueOnce(new ApiError(500, 'INTERNAL_ERROR', 'Failed', 'req-aud'))
      .mockResolvedValueOnce({
        items: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      });

    renderAuditApp('/admin/audit?entityType=EVENT&entityId=11111111-1111-4111-8111-111111111111');

    await waitFor(() => {
      expect(mockGetAuditLogs).toHaveBeenCalledWith(
        {
          entityType: 'EVENT',
          entityId: '11111111-1111-4111-8111-111111111111',
          page: 1,
          limit: 20,
        },
        expect.anything(),
      );
    });

    // Invalid UUID blocks API call
    const entityInput = screen.getByLabelText('Entity ID');
    await user.clear(entityInput);
    await user.type(entityInput, 'not-a-uuid');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(await screen.findByText(/Enter a valid UUID/i)).toBeInTheDocument();
    expect(mockGetAuditLogs).toHaveBeenCalledTimes(1);

    // Valid filter by action triggers query -> error -> Retry -> empty state
    await user.clear(entityInput);
    await user.selectOptions(screen.getByLabelText('Action'), 'BOOKING_CREATED');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText(/No audit records match/i)).toBeInTheDocument();
  });
});
