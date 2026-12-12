import { useEffect, useRef, type ReactNode } from 'react';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  title: string;
  children: ReactNode;
}

export function Dialog({ open, onClose, titleId, title, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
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
      className="m-auto w-[min(520px,calc(100vw-2rem))] border border-ink border-t-4 bg-paper p-6 text-ink backdrop:bg-ink/50"
    >
      <div className="flex items-start justify-between gap-4 border-b border-ink/25 pb-3">
        <h2 id={titleId} className="font-display text-2xl font-normal text-ink">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="min-h-[36px] px-2 font-mono text-xs uppercase tracking-[0.12em] text-ink-soft hover:text-ink"
        >
          Close &times;
        </button>
      </div>
      <div className="mt-5">{children}</div>
    </dialog>
  );
}
