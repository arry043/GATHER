import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const cardVariants = cva('rounded-2xl transition-colors duration-state-change', {
  variants: {
    variant: {
      outlined: 'bg-paper-white border border-hairline text-ink-black',
      filled: 'bg-mist-gray border border-transparent text-ink-black',
      elevated: 'bg-paper-white border border-hairline shadow-elevated rounded-xl text-ink-black',
      accent: 'bg-blush-peach border border-transparent text-sienna-brown',
    },
    padding: {
      none: 'p-0',
      sm: 'p-s16',
      md: 'p-s20',
      lg: 'p-s24',
      xl: 'p-s40',
    },
  },
  defaultVariants: {
    variant: 'outlined',
    padding: 'lg',
  },
});

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant, padding, ...props }, ref) => {
    return (
      <div ref={ref} className={cn(cardVariants({ variant, padding }), className)} {...props} />
    );
  },
);

Card.displayName = 'Card';
