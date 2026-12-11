import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError = false, rows = 4, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        rows={rows}
        aria-invalid={hasError || undefined}
        className={cn(
          'w-full rounded-lg border bg-paper-white px-s16 py-s12 font-label text-label-sm text-ink-black placeholder:text-smoke-gray transition-colors duration-state-change focus:outline-none resize-y',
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

Textarea.displayName = 'Textarea';
