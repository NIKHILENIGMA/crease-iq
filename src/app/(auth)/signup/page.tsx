'use client';

import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { Button } from '@/components/ui/button';
import { signUp } from '@/lib/auth-client';

function SignupPreviewCard() {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-800/60 p-5 backdrop-blur-xs">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-700/80 pb-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          Instant Squad Onboarding
        </span>
        <span className="rounded-full bg-primary/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-rose-300">
          CRIQ-8492
        </span>
      </div>

      <ul className="mt-4 space-y-2.5 text-xs text-zinc-300">
        <li className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>Offline-first ball-by-ball scorer</span>
        </li>
        <li className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>Phase-wise coach analytics &amp; form trends</span>
        </li>
        <li className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>Private personal player stats</span>
        </li>
      </ul>
    </div>
  );
}

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') ?? '/teams';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const result = await signUp.email({ name, email, password });
      if (result.error) {
        setError(result.error.message ?? 'Could not create account');
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch {
      setError('Unable to sign up. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthSplitShell
      headline="Built for coaches, scorers, and players."
      subtitle="Create your account to launch a team or claim your pre-scored match history."
      previewCard={<SignupPreviewCard />}
    >
      <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
        Create your account
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Set up your coach profile or join an existing cricket squad.
      </p>

      {error ? (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="name" className="text-sm font-medium text-foreground">
            Full name
          </label>
          <input
            id="name"
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring"
            placeholder="Rahul Dravid"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="text-sm font-medium text-foreground">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring"
            placeholder="rahul@club.com"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-sm font-medium text-foreground">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring"
            placeholder="At least 8 characters"
          />
        </div>

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? 'Creating account...' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link
          href={`/login?next=${encodeURIComponent(nextPath)}`}
          className="font-medium text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthSplitShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background p-8 text-sm text-muted-foreground">
          Loading...
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}
