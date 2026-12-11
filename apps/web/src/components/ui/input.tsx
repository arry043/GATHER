import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  leadingIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError = false, leadingIcon, type = 'text', ...props }, ref) => {
    if (leadingIcon) {
      return (
        <div className="relative w-full">
          <span
            className="pointer-events-none absolute left-s12 top-1/2 -translate-y-1/2 text-slate-gray"
            aria-hidden="true"
          >
            {leadingIcon}
          </span>
          <input
            ref={ref}
            type={type}
            aria-invalid={hasError || undefined}
            className={cn(
              'w-full rounded-lg border bg-paper-white pl-s40 pr-s16 py-s8 font-label text-label-sm text-ink-black placeholder:text-smoke-gray transition-colors duration-state-change focus:outline-none',
              hasError
                ? 'border-sienna-brown focus:border-sienna-brown'
                : 'border-hairline focus:border-ink-black',
              'disabled:cursor-not-allowed disabled:bg-fog-white disabled:text-smoke-gray',
              className,
            )}
            {...props}
          />
        </div>
      );
    }

    return (
      <input
        ref={ref}
        type={type}
        aria-invalid={hasError || undefined}
        className={cn(
          'w-full rounded-lg border bg-paper-white px-s16 py-s8 font-label text-label-sm text-ink-black placeholder:text-smoke-gray transition-colors duration-state-change focus:outline-none',
          hasError
            ? 'border-sienna-brown focus:border-sienna-brown'
            : 'border-hairline focus:border-ink-black',
          'disabled:cursor-not-allowed disabled:bg-fog-white disabled:text-smoke-gray',
          className,
        )}
        {...props}
      />
    );
  },
);

Input.displayName = 'Input';
