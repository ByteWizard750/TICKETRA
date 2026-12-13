import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { SectionsMenu } from './SectionsMenu';

function renderMenu(props: Partial<React.ComponentProps<typeof SectionsMenu>> = {}) {
  const onClose = props.onClose ?? vi.fn();
  const onSignOut = props.onSignOut ?? vi.fn();
  return {
    onClose,
    onSignOut,
    ...render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="*"
            element={
              <SectionsMenu
                open={props.open ?? true}
                onClose={onClose}
                isAdmin={props.isAdmin ?? false}
                userName={props.userName ?? 'Asha Rao'}
                onSignOut={onSignOut}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    ),
  };
}

describe('SectionsMenu', () => {
  it('opens and closes cleanly via the Close button and Escape/close event', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { container, rerender } = renderMenu({ open: true, onClose });

    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    expect(dialog).toHaveAttribute('open');

    await user.click(screen.getByRole('button', { name: /Close/i }));
    expect(onClose).toHaveBeenCalled();

    const callsAfterClick = onClose.mock.calls.length;
    fireEvent(dialog, new Event('close'));
    expect(onClose.mock.calls.length).toBeGreaterThan(callsAfterClick);

    rerender(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="*"
            element={
              <SectionsMenu
                open={false}
                onClose={onClose}
                isAdmin={false}
                userName="Asha Rao"
                onSignOut={vi.fn()}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(dialog).not.toHaveAttribute('open');
  });

  it('renders admin link only for admins and handles navigation and sign out', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSignOut = vi.fn();

    const { rerender } = renderMenu({ open: true, isAdmin: false, onClose, onSignOut });
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'My Bookings' }));
    expect(onClose).toHaveBeenCalled();

    rerender(
      <MemoryRouter initialEntries={['/']}>
        <SectionsMenu open={true} onClose={onClose} isAdmin={true} onSignOut={onSignOut} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
