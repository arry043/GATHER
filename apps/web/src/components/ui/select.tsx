import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, hasError = false, children, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <select
          ref={ref}
          aria-invalid={hasError || undefined}
          className={cn(
            'w-full appearance-none rounded-lg border bg-paper-white pl-s16 pr-s40 py-s8 font-label text-label-sm text-ink-black transition-colors duration-state-change focus:outline-none',
            hasError
              ? 'border-sienna-brown focus:border-sienna-brown'
              : 'border-hairline focus:border-ink-black',
            'disabled:cursor-not-allowed disabled:bg-fog-white disabled:text-smoke-gray',
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-s12 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-gray"
          aria-hidden="true"
        />
      </div>
    );
  },
);

Select.displayName = 'Select';
