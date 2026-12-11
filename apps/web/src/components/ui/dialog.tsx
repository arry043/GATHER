'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
}: DialogProps) {
  const titleId = React.useId();

  React.useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-black/40 p-s16"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-hairline bg-paper-white p-s24 shadow-elevated transition-all duration-surface-enter ease-surface-enter',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-s16 mb-s16">
          <div>
            <h2 id={titleId} className="font-body text-heading-sm text-ink-black">
              {title}
            </h2>
            {description ? (
              <p className="mt-s4 font-label text-label-sm text-slate-gray">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-s32 h-s32 rounded-full border border-hairline flex items-center justify-center text-slate-gray hover:bg-mist-gray hover:text-ink-black transition-colors duration-state-change shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="text-body-md text-ink-black">{children}</div>

        {footer ? (
          <div className="mt-s24 pt-s16 border-t border-hairline flex flex-wrap items-center justify-end gap-s12">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
