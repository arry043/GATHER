import { ShellPlaceholder } from '@/components/layout/shell-placeholder';

export default function AboutPage() {
  return (
    <div className="max-w-container mx-auto px-s16 sm:px-s32 py-s64">
      <ShellPlaceholder
        title="About GATHER"
        description="Editorial minimalism for event management and registration."
        phaseNote="GATHER is currently in Phase 01 (Design System and Application Shell)."
        backHref="/"
        backLabel="Back to homepage"
      />
    </div>
  );
}
