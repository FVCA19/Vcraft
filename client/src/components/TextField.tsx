import type { InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; id: string; error?: string | null };

export function TextField({ label, id, error, className = '', ...props }: Props) {
  return <div className="flex flex-col gap-1.5">
    <label htmlFor={id} className="font-label text-label-lg font-medium text-on-surface">{label}</label>
    <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} className={`w-full rounded-xl bg-surface-elevated border ${error ? 'border-status-rejected' : 'border-soft-silk-sand'} px-4 py-3.5 font-body text-body-md text-on-surface placeholder:text-on-surface-muted/70 focus:border-accent ${className}`} {...props} />
    {error && <p id={`${id}-error`} role="alert" className="font-body text-body-md text-status-rejected">{error}</p>}
  </div>;
}
