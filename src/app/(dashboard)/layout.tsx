import { type ReactNode, Suspense } from 'react';
import { SharedAppShell } from '@/components/layout/app-shell';
import { TeamsQueryProvider } from '@/hooks/use-teams';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <TeamsQueryProvider>
      <Suspense fallback={<div className="min-h-screen bg-background" />}>
        <SharedAppShell>{children}</SharedAppShell>
      </Suspense>
    </TeamsQueryProvider>
  );
}
