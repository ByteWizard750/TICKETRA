import type { ReactNode } from 'react';

export interface ErrorPanelProps {
  heading?: string;
  message: string | string[];
  requestId?: string | null;
  action?: ReactNode;
}

export function ErrorPanel({
  heading = "That didn't work",
  message,
  requestId,
  action,
}: ErrorPanelProps) {
  const messages = Array.isArray(message) ? message : [message];

  return (
    <div
      role="alert"
      className="border border-ink border-t-4 border-t-danger bg-paper px-4 py-3 text-ink"
    >
      <p className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-danger">
        {heading}
      </p>

      {messages.length === 1 ? (
        <p className="mt-1 font-sans text-sm text-ink">{messages[0]}</p>
      ) : (
        <ul className="mt-1 list-disc space-y-1 pl-5 font-sans text-sm text-ink">
          {messages.map((item, idx) => (
            <li key={`${idx}-${item}`}>{item}</li>
          ))}
        </ul>
      )}

      {requestId ? (
        <p className="mt-2 font-mono text-xs text-ink-soft">Reference: {requestId}</p>
      ) : null}

      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
