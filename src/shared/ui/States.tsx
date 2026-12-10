import type { ReactNode } from 'react';
import { Button } from './Button';

type StateProps = { title: string; description: string; icon?: ReactNode };

export function EmptyState({
  title,
  description,
  icon,
  children,
}: StateProps & { children?: ReactNode }) {
  return (
    <section className="border-y border-border py-6">
      {icon && <div className="mb-3 text-muted">{icon}</div>}
      <h2 className="ds-section-heading">{title}</h2>
      <p className="mt-2 max-w-prose text-secondary">{description}</p>
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

export function ErrorState({
  title,
  description,
  onRetry,
}: Omit<StateProps, 'icon'> & { onRetry?: () => void }) {
  return (
    <section className="border-y border-border py-6">
      <div role="alert">
        <h2 className="ds-section-heading text-destructive">{title}</h2>
        <p className="mt-2 max-w-prose text-secondary">{description}</p>
      </div>
      {onRetry && (
        <Button className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </section>
  );
}
