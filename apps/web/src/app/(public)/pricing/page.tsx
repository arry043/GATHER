import { ShellPlaceholder } from '@/components/layout/shell-placeholder';

export default function PricingPage() {
  return (
    <div className="max-w-container mx-auto px-s16 sm:px-s32 py-s64">
      <ShellPlaceholder
        title="Pricing"
        description="Simple, transparent plans for organizations, universities, and communities."
        phaseNote="Plan tiers and billing details are deferred until post-core phases."
        backHref="/"
        backLabel="Back to homepage"
      />
    </div>
  );
}
