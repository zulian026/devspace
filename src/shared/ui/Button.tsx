import type { ComponentProps } from 'react';

const variants = {
  primary:
    'border-transparent bg-accent text-accent-foreground hover:opacity-90',
  secondary: 'border-strong-border bg-canvas text-foreground hover:bg-hover',
  ghost:
    'border-transparent text-secondary hover:bg-hover hover:text-foreground',
  destructive:
    'border-transparent bg-destructive text-destructive-foreground hover:opacity-90',
} as const;

type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof variants;
};

export function Button({
  variant = 'secondary',
  type = 'button',
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-control border px-3 text-ui font-medium disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function IconButton({
  label,
  className = '',
  ...props
}: Omit<ButtonProps, 'aria-label'> & { label: string }) {
  return (
    <Button
      aria-label={label}
      title={label}
      className={`ds-icon-button min-w-9 ${className}`}
      variant="ghost"
      {...props}
    />
  );
}
