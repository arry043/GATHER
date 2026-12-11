import * as React from 'react';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-hairline bg-paper-white p-s40 text-center flex flex-col items-center justify-center gap-s12',
        className,
      )}
    >
      {icon ? (
        <div className="w-s40 h-s40 rounded-full bg-mist-gray text-ink-black flex items-center justify-center">
          {icon}
        </div>
      ) : null}
      <h3 className="font-body text-body-lg font-medium text-ink-black">{title}</h3>
      <p className="font-label text-label-sm text-slate-gray max-w-md">{description}</p>
      {action ? <div className="pt-s8">{action}</div> : null}
    </div>
  );
}
