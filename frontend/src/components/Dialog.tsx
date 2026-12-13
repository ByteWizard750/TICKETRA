import { useEffect, useRef, type ReactNode } from 'react';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  title: string;
  mobileSheet?: boolean;
  children: ReactNode;
}

export function Dialog({
  open,
  onClose,
  titleId,
  title,
  mobileSheet = false,
  children,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (open) {
      if (!previousFocusRef.current && document.activeElement instanceof HTMLElement) {
        previousFocusRef.current = document.activeElement;
      }
      if (el && !el.open) {
        el.showModal();
      }
      return;
    }

    if (el && el.open) {
      el.close();
    }
    if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={`${
        mobileSheet
          ? 'mb-0 mt-auto w-full max-w-full sm:m-auto sm:w-[min(520px,calc(100vw-2rem))]'
          : 'm-auto w-[min(520px,calc(100vw-2rem))]'
      } border border-ink border-t-4 bg-paper p-6 text-ink backdrop:bg-ink/50`}
    >
      <div className="flex items-start justify-between gap-4 border-b border-ink/25 pb-3">
        <h2 id={titleId} className="font-display text-2xl font-normal text-ink">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="min-h-[44px] min-w-[44px] shrink-0 whitespace-nowrap px-2 font-mono text-xs uppercase tracking-[0.12em] text-ink-soft hover:text-ink"
        >
          Close &times;
        </button>
      </div>
      <div className="mt-5">{children}</div>
    </dialog>
  );
}
