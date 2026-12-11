import * as React from 'react';
import { cn } from '@/lib/utils';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <label
        htmlFor={inputId}
        className={cn('inline-flex items-center gap-s8 cursor-pointer select-none', className)}
      >
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          className="h-4 w-4 rounded-sm border border-hairline text-ink-black accent-ink-black focus:ring-0"
          {...props}
        />
        {label ? <span className="font-label text-label-sm text-ink-black">{label}</span> : null}
      </label>
    );
  },
);

Checkbox.displayName = 'Checkbox';
