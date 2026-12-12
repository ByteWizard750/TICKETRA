import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'outline' | 'danger' | 'text';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'min-h-[48px] bg-ink text-paper px-6 py-3 font-sans font-semibold text-sm tracking-[0.04em] hover:bg-vermilion-deep active:bg-vermilion-deep active:translate-y-[1px] disabled:bg-paper-deep disabled:text-ink-soft disabled:cursor-not-allowed transition-colors duration-150',
  outline:
    'min-h-[44px] border border-ink bg-paper text-ink px-5 py-2.5 font-sans font-semibold text-sm hover:bg-paper-deep active:translate-y-[1px] disabled:bg-paper-deep disabled:text-ink-soft disabled:cursor-not-allowed transition-colors duration-150',
  danger:
    'min-h-[44px] bg-danger text-paper px-5 py-2.5 font-sans font-semibold text-sm hover:bg-vermilion-deep active:translate-y-[1px] disabled:bg-paper-deep disabled:text-ink-soft disabled:cursor-not-allowed transition-colors duration-150',
  text: 'min-h-[44px] inline-flex items-center px-1 font-sans font-semibold text-sm underline underline-offset-4 text-ink hover:text-vermilion-deep disabled:text-ink-soft disabled:no-underline disabled:cursor-not-allowed',
};

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={`${VARIANT_CLASSES[variant]} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}
