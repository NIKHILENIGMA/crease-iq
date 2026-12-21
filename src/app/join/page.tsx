'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { TeamsQueryProvider, useAcceptInviteMutation } from '@/hooks/use-teams';
import { ApiClientError } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';

function JoinTeamContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const { data: session, isPending: sessionPending } = useSession();
  const acceptInvite = useAcceptInviteMutation();
  const [error, setError] = useState<string | null>(null);

  if (sessionPending) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md items-center justify-center px-4">
        <div className="h-32 w-full animate-pulse rounded-xl bg-muted" />
      </main>
    );
  }

  if (!token) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4">
        <div className="rounded-xl border bg-card p-6 text-center shadow-sm">
          <h1 className="text-xl font-semibold">Missing invite token</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Ask your coach to share a valid team join or player claim link.
          </p>
          <Link href="/teams" className={buttonVariants({ className: 'mt-4' })}>
            Go to teams
          </Link>
        </div>
      </main>
    );
  }

  if (!session?.user) {
    const nextUrl = `/join?token=${encodeURIComponent(token)}`;
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4">
        <div className="rounded-xl border bg-card p-6 text-center shadow-sm">
          <h1 className="text-xl font-semibold">Join cricket team</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in or create an account to accept this team invitation.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <Link href={`/signup?next=${encodeURIComponent(nextUrl)}`} className={buttonVariants()}>
              Create account
            </Link>
            <Link
              href={`/login?next=${encodeURIComponent(nextUrl)}`}
              className={buttonVariants({ variant: 'outline' })}
            >
              Sign in
            </Link>
          </div>
        </div>
      </main>
    );
  }

  async function handleAccept() {
    setError(null);
    try {
      const result = await acceptInvite.mutateAsync(token);
      router.push(`/teams/${result.teamId}/roster`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to accept invite');
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4">
      <div className="rounded-xl border bg-card p-6 text-center shadow-sm">
        <h1 className="text-xl font-semibold">Accept team invitation</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Signed in as <strong>{session.user.email}</strong>
        </p>

        {error ? (
          <div
            role="alert"
            className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </div>
        ) : null}

        <Button className="mt-5 w-full" onClick={handleAccept} disabled={acceptInvite.isPending}>
          {acceptInvite.isPending ? 'Joining team...' : 'Join team'}
        </Button>
      </div>
    </main>
  );
}

export default function JoinPage() {
  return (
    <TeamsQueryProvider>
      <Suspense
        fallback={<div className="p-8 text-center text-sm text-muted-foreground">Loading...</div>}
      >
        <JoinTeamContent />
      </Suspense>
    </TeamsQueryProvider>
  );
}
