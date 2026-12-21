import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'accent' | 'outline' };

const variants = {
  primary: 'bg-primary text-on-primary',
  accent: 'bg-accent text-on-accent',
  outline: 'bg-surface-elevated text-primary border border-soft-silk-sand',
};

export function Button({ variant = 'accent', className = '', type = 'button', ...props }: Props) {
  return <button type={type} className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-label font-medium transition-opacity hover:opacity-90 disabled:opacity-50 ${variants[variant]} ${className}`} {...props} />;
}
