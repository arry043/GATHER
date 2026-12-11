import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils';

export interface ShellPlaceholderProps {
  title: string;
  description: string;
  phaseNote: string;
  backHref: string;
  backLabel: string;
}

export function ShellPlaceholder({
  title,
  description,
  phaseNote,
  backHref,
  backLabel,
}: ShellPlaceholderProps) {
  return (
    <div className="flex flex-col gap-s24">
      <div>
        <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black mb-s4">
          {title}
        </h1>
        <p className="font-body text-body text-slate-gray">{description}</p>
      </div>

      <EmptyState
        title={`${title} module`}
        description={phaseNote}
        action={
          <Link
            href={backHref}
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
          >
            {backLabel}
          </Link>
        }
      />
    </div>
  );
}
