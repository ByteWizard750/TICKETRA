import type { InputHTMLAttributes, ReactNode } from 'react';

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  trailing?: ReactNode;
}

export function Field({
  id,
  label,
  hint,
  error,
  trailing,
  className = '',
  ...props
}: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block font-sans text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft"
      >
        {label}
      </label>

      <div className="relative flex items-stretch">
        <input
          id={id}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={`min-h-[44px] w-full border bg-paper px-3 py-2 font-sans text-base text-ink placeholder:italic placeholder:text-muted ${
            error ? 'border-danger' : 'border-muted'
          } ${trailing ? 'pr-20' : ''} ${className}`.trim()}
          {...props}
        />
        {trailing ? <div className="flex items-center border border-l-0 border-muted">{trailing}</div> : null}
      </div>

      {hint ? (
        <p id={hintId} className="font-sans text-xs text-ink-soft">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p id={errorId} className="font-sans text-xs font-semibold text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
