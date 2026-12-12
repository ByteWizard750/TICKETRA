export interface PasswordToggleProps {
  visible: boolean;
  onToggle: () => void;
}

export function PasswordToggle({ visible, onToggle }: PasswordToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={visible}
      onClick={onToggle}
      className="px-3 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-soft hover:text-ink"
    >
      {visible ? 'Hide' : 'Show'}
    </button>
  );
}
