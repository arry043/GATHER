import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            'display',
            'display-mobile',
            'heading-lg',
            'heading-lg-mobile',
            'heading',
            'heading-mobile',
            'heading-sm',
            'subheading',
            'body-lg',
            'body',
            'body-md',
            'caption',
            'label-sm',
            'mono-sm',
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
