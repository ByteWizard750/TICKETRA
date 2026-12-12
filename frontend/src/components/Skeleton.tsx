export interface SkeletonProps {
  rows?: number;
  label?: string;
}

export function Skeleton({ rows = 4, label = 'Loading programme' }: SkeletonProps) {
  return (
    <div aria-busy="true" aria-label={label} className="space-y-4 py-4">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="border-b border-ink/25 py-3">
          <div className="h-3 w-24 bg-paper-deep" />
          <div className="mt-2 h-5 w-2/3 bg-paper-deep" />
        </div>
      ))}
    </div>
  );
}
