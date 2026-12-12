import { useEffect, useRef } from 'react';

export interface PageHeadingProps {
  title: string;
  kicker?: string;
  standfirst?: string;
  size?: 'xl' | 'page';
  focusOnMount?: boolean;
}

export function PageHeading({
  title,
  kicker,
  standfirst,
  size = 'page',
  focusOnMount = true,
}: PageHeadingProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusOnMount) {
      headingRef.current?.focus();
    }
  }, [focusOnMount, title]);

  const sizeClass =
    size === 'xl'
      ? 'text-[clamp(3rem,8vw,6.5rem)] leading-[0.94] tracking-[-0.02em]'
      : 'text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.96] tracking-[-0.02em]';

  return (
    <div className="space-y-2">
      {kicker ? (
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-soft">{kicker}</p>
      ) : null}
      <h1
        ref={headingRef}
        tabIndex={-1}
        className={`font-display font-normal text-ink text-balance outline-none ${sizeClass}`}
      >
        {title}
      </h1>
      {standfirst ? (
        <p className="font-display italic text-xl text-ink-soft text-pretty">{standfirst}</p>
      ) : null}
    </div>
  );
}
