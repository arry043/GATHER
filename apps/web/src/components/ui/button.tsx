import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-s8 rounded-full font-body transition-all duration-state-change ease-state-change disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap select-none',
  {
    variants: {
      variant: {
        primary:
          'bg-ink-black text-paper-white border border-ink-black hover:opacity-90 active:opacity-85',
        secondary:
          'bg-transparent text-ink-black border border-ink-black hover:bg-mist-gray active:bg-mist-gray',
        outline:
          'bg-paper-white text-ink-black border border-hairline hover:bg-mist-gray active:bg-mist-gray',
        ghost: 'bg-transparent text-ink-black border border-transparent hover:bg-mist-gray',
        accent: 'bg-blush-peach text-sienna-brown border border-blush-peach hover:opacity-90',
        link: 'bg-transparent text-ink-black border-none px-0 py-0 rounded-none hover:underline',
      },
      size: {
        sm: 'px-s16 py-s8 text-label-sm',
        md: 'px-s20 py-s8 text-body-md',
        lg: 'px-s24 py-s12 text-body-md',
        icon: 'w-s40 h-s40 p-0',
        'icon-sm': 'w-s32 h-s32 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, isLoading = false, disabled, children, type = 'button', ...props },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {isLoading ? (
          <>
            <span
              className="inline-block h-s16 w-s16 animate-spin rounded-full border-2 border-current border-t-transparent"
              aria-hidden="true"
            />
            <span>{children}</span>
          </>
        ) : (
          children
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';
