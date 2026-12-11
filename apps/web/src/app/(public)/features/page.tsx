import { ShellPlaceholder } from '@/components/layout/shell-placeholder';

export default function FeaturesPage() {
  return (
    <div className="max-w-container mx-auto px-s16 sm:px-s32 py-s64">
      <ShellPlaceholder
        title="Platform Features"
        description="No-code event landing pages, dynamic registration forms, QR tickets, and attendee check-in."
        phaseNote="Detailed feature showcase pages will be expanded alongside the core modules."
        backHref="/"
        backLabel="Back to homepage"
      />
    </div>
  );
}
