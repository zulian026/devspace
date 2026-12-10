import type { ComponentProps } from 'react';

const fieldStyle =
  'min-h-9 w-full rounded-control border border-strong-border bg-canvas px-3 py-2 text-foreground placeholder:text-muted disabled:cursor-not-allowed disabled:bg-surface aria-invalid:border-destructive';

export function Input({ className = '', ...props }: ComponentProps<'input'>) {
  return <input className={`${fieldStyle} ${className}`} {...props} />;
}

export function Textarea({
  className = '',
  ...props
}: ComponentProps<'textarea'>) {
  return (
    <textarea className={`${fieldStyle} resize-y ${className}`} {...props} />
  );
}

export function Label({ className = '', ...props }: ComponentProps<'label'>) {
  return (
    <label
      className={`text-ui font-medium text-foreground ${className}`}
      {...props}
    />
  );
}
