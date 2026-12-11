import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const badgeVariants = cva(
  'inline-flex items-center gap-s4 rounded-full px-s12 py-s4 font-label text-label-sm whitespace-nowrap',
  {
    variants: {
      variant: {
        neutral: 'bg-mist-gray text-ink-black',
        accent: 'bg-blush-peach text-sienna-brown',
        solid: 'bg-ink-black text-paper-white',
        outline: 'bg-paper-white border border-hairline text-slate-gray',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
