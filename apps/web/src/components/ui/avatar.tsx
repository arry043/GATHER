import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const avatarVariants = cva(
  'inline-flex items-center justify-center rounded-full font-label font-medium shrink-0 select-none overflow-hidden',
  {
    variants: {
      size: {
        sm: 'w-s32 h-s32 text-label-sm',
        md: 'w-s40 h-s40 text-label-sm',
        lg: 'w-12 h-12 text-body-md',
      },
      tone: {
        accent: 'bg-blush-peach text-sienna-brown',
        neutral: 'bg-mist-gray text-ink-black',
        solid: 'bg-ink-black text-paper-white',
      },
    },
    defaultVariants: {
      size: 'sm',
      tone: 'accent',
    },
  },
);

export interface AvatarProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof avatarVariants> {
  initials: string;
  label?: string;
}

export function Avatar({ className, size, tone, initials, label, ...props }: AvatarProps) {
  return (
    <div
      role="img"
      aria-label={label ?? initials}
      className={cn(avatarVariants({ size, tone }), className)}
      {...props}
    >
      {initials.slice(0, 2).toUpperCase()}
    </div>
  );
}
