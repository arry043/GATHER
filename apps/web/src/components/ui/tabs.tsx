'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TabItem {
  id: string;
  label: string;
  content: React.ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  defaultTabId?: string;
  className?: string;
}

export function Tabs({ items, defaultTabId, className }: TabsProps) {
  const [activeId, setActiveId] = React.useState(defaultTabId ?? items[0]?.id ?? '');
  const baseId = React.useId();

  const activeTab = items.find((item) => item.id === activeId) ?? items[0];

  return (
    <div className={cn('flex flex-col gap-s16', className)}>
      <div
        role="tablist"
        className="inline-flex w-fit max-w-full overflow-x-auto items-center gap-s4 rounded-full bg-mist-gray p-s4"
      >
        {items.map((item) => {
          const isSelected = item.id === activeTab?.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${item.id}`}
              onClick={() => setActiveId(item.id)}
              className={cn(
                'rounded-full px-s16 py-s4 font-label text-label-sm transition-colors duration-state-change whitespace-nowrap',
                isSelected
                  ? 'bg-paper-white text-ink-black'
                  : 'text-slate-gray hover:text-ink-black',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {activeTab ? (
        <div
          role="tabpanel"
          id={`${baseId}-panel-${activeTab.id}`}
          aria-labelledby={`${baseId}-tab-${activeTab.id}`}
        >
          {activeTab.content}
        </div>
      ) : null}
    </div>
  );
}
