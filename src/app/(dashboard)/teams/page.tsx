'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TeamForm } from '@/components/teams/team-form';
import { Button, buttonVariants } from '@/components/ui/button';
import { TeamsQueryProvider, useTeamsQuery } from '@/hooks/use-teams';
import { signOut, useSession } from '@/lib/auth-client';

function TeamsContent() {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = useSession();
  const { data: teams, isLoading, isError, error } = useTeamsQuery();

  if (sessionPending) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-8">
        <div className="h-24 animate-pulse rounded-xl bg-muted" />
      </main>
    );
  }

  if (!session?.user) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center px-4 text-center">
        <h1 className="text-xl font-semibold">Sign in required</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Please sign in to view or create your cricket teams.
        </p>
        <Link href="/login?next=/teams" className={buttonVariants({ className: 'mt-4' })}>
          Go to sign in
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your Teams</h1>
          <p className="text-sm text-muted-foreground">Signed in as {session.user.name}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await signOut();
            router.push('/login');
          }}
        >
          Sign out
        </Button>
      </header>

      <TeamForm />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Team Switcher</h2>

        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error instanceof Error ? error.message : 'Failed to load teams.'}
          </div>
        ) : !teams || teams.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <p className="font-medium">No teams yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Create your first team above or open an invite link shared by your coach.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {teams.map((team) => (
              <div
                key={team.teamId}
                className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  {team.logoUrl ? (
                    <Image
                      src={team.logoUrl}
                      alt={team.name}
                      width={40}
                      height={40}
                      unoptimized
                      className="h-10 w-10 rounded-full border object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                      {team.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="font-semibold">{team.name}</p>
                    <p className="text-xs capitalize text-muted-foreground">Role: {team.role}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                  <Link
                    href={`/teams/${team.teamId}/roster`}
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    Roster
                  </Link>
                  <Link
                    href={`/teams/${team.teamId}/matches`}
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    Matches
                  </Link>
                  <Link
                    href={`/teams/${team.teamId}/analytics`}
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    Analytics
                  </Link>
                  {team.role === 'coach' ? (
                    <Link
                      href={`/teams/${team.teamId}/matches/new`}
                      className={buttonVariants({ size: 'sm' })}
                    >
                      Create match
                    </Link>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function TeamsPage() {
  return (
    <TeamsQueryProvider>
      <TeamsContent />
    </TeamsQueryProvider>
  );
}
