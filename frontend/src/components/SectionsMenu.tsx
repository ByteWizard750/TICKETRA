import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

export interface SectionsMenuProps {
  open: boolean;
  onClose: () => void;
  isAdmin: boolean;
  userName?: string;
  onSignOut: () => void;
}

export function SectionsMenu({
  open,
  onClose,
  isAdmin,
  userName,
  onSignOut,
}: SectionsMenuProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label="Sections menu"
      className="m-0 h-full max-h-full w-full max-w-full bg-paper p-6 text-ink backdrop:bg-ink/40"
    >
      <div className="flex items-center justify-between border-b-4 border-ink pb-4">
        <span className="font-display italic text-2xl">The Programme</span>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-3 font-mono text-xs uppercase tracking-[0.12em] underline underline-offset-4"
        >
          Close ×
        </button>
      </div>

      <nav aria-label="Mobile sections" className="mt-8 flex flex-col gap-4">
        <Link to="/" onClick={onClose} className="min-h-[44px] font-display text-3xl">
          Browse
        </Link>
        <Link to="/bookings" onClick={onClose} className="min-h-[44px] font-display text-3xl">
          My Bookings
        </Link>
        {isAdmin ? (
          <Link to="/admin" onClick={onClose} className="min-h-[44px] font-display text-3xl">
            Admin
          </Link>
        ) : null}
      </nav>

      <div className="mt-10 border-t border-ink pt-4">
        {userName ? (
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-ink-soft">{userName}</p>
        ) : null}
        <button
          type="button"
          onClick={() => {
            onClose();
            onSignOut();
          }}
          className="mt-2 min-h-[44px] font-sans text-sm font-semibold underline underline-offset-4 hover:text-vermilion-deep"
        >
          Sign out
        </button>
      </div>
    </dialog>
  );
}
