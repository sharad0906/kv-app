import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

export function Button({ variant = 'primary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'accent' | 'secondary' }) {
  const v = { primary: 'bg-primary text-white', accent: 'bg-accent text-white', secondary: 'bg-card text-primary border border-line' }[variant];
  return <button {...p} className={`h-12 min-w-11 rounded-xl px-4 text-[15px] font-bold disabled:opacity-50 ${v} ${className}`} />;
}
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-hairline bg-card p-4 shadow-[0_3px_10px_rgba(15,23,42,0.05)] ${className}`}>{children}</div>;
}
export function Field({ label, error, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold text-muted">{label}</span>
      <input {...p} aria-invalid={!!error} className={`h-12 w-full rounded-md border bg-card px-3.5 text-sm font-semibold outline-none focus:border-primary ${error ? 'border-danger' : 'border-line'}`} />
      {error ? <span role="alert" className="mt-1 block text-xs text-danger">{error}</span> : null}
    </label>
  );
}
