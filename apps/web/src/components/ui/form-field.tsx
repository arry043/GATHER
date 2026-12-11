import * as React from 'react';
import { cn } from '@/lib/utils';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

export function FormField({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-s8', className)}>
      <label htmlFor={htmlFor} className="font-label text-label-sm font-medium text-ink-black">
        {label}
        {required ? (
          <span className="ml-s4 text-sienna-brown" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p role="alert" className="font-label text-label-sm text-sienna-brown">
          {error}
        </p>
      ) : hint ? (
        <p className="font-label text-label-sm text-slate-gray">{hint}</p>
      ) : null}
    </div>
  );
}
