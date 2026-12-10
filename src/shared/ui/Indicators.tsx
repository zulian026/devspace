import type { ReactNode } from 'react';

export function Separator() {
  return <hr className="border-border" />;
}

export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex rounded-control border border-border bg-surface px-1.5 py-0.5 text-meta font-medium text-secondary">
      {children}
    </span>
  );
}

export function LocalUserIndicator({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2 text-ui text-secondary">
      <span
        aria-hidden="true"
        className="grid size-7 shrink-0 place-items-center rounded-control border border-border bg-surface font-medium text-foreground"
      >
        L
      </span>
      <span className={compact ? 'sr-only' : undefined}>Local session</span>
    </div>
  );
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <span
      role="status"
      className="inline-flex items-center gap-2 text-ui text-secondary"
    >
      <span
        aria-hidden="true"
        className="size-4 rounded-full border-2 border-current border-e-transparent motion-safe:animate-spin"
      />
      {label}
    </span>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`h-3 rounded-control bg-surface ${className}`}
    />
  );
}
