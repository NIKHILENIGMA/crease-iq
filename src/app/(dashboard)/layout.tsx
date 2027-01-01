import { type ReactNode, Suspense } from 'react';
import { SharedAppShell } from '@/components/layout/app-shell';
import { WorkspaceLoader } from '@/components/layout/workspace-loader';
import { TeamsQueryProvider } from '@/hooks/use-teams';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <TeamsQueryProvider>
      <Suspense fallback={<WorkspaceLoader />}>
        <SharedAppShell>{children}</SharedAppShell>
      </Suspense>
    </TeamsQueryProvider>
  );
}
