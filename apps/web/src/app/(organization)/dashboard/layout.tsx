import { AuthProvider } from '@/components/auth/auth-provider';
import { OrgShell } from '@/components/dashboard/org-shell';

export default function OrganizationDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <OrgShell>{children}</OrgShell>
    </AuthProvider>
  );
}
