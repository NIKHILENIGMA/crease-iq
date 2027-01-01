'use client';

import { Lock } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { PasswordInput } from '@/components/auth/password-input';
import { BrandLogo } from '@/components/brand-logo';
import { Button } from '@/components/ui/button';
import { signIn } from '@/lib/auth-client';
import { emailSchema, loginSchema } from '@/lib/validators/auth';

function LoginPreviewCard() {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-800/60 p-5 backdrop-blur-xs">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-700/80 pb-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          Mumbai Strikers
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Offline Synced
        </span>
      </div>

      <div className="mt-3.5 flex items-baseline gap-2.5">
        <span className="font-mono text-3xl font-bold tabular-nums text-white">148/4</span>
        <span className="font-mono text-xs tabular-nums text-zinc-400">17.2 ov • CRR 8.54</span>
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-zinc-300">
        <Lock className="h-3.5 w-3.5 text-primary" />
        <span>Role-restricted stat privacy enabled</span>
      </div>
    </div>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') ?? '/teams';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const isEmailValid = emailSchema.safeParse(email).success;

  function handleEmailChange(value: string) {
    setEmail(value);
    if (fieldErrors.email) {
      const check = emailSchema.safeParse(value);
      setFieldErrors((prev) => ({
        ...prev,
        email: check.success ? undefined : check.error.issues[0]?.message,
      }));
    }
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({
        ...prev,
        password: value.length > 0 ? undefined : 'Password is required',
      }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'email' && !nextErrors.email) nextErrors.email = issue.message;
        if (key === 'password' && !nextErrors.password) nextErrors.password = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setPending(true);
    try {
      const result = await signIn.email({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (result.error) {
        setError(result.error.message ?? 'Invalid email or password');
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch {
      setError('Unable to sign in. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthSplitShell
      headline="Welcome back to the pavilion."
      subtitle="Sign in to score live matches, manage your squad, and inspect phase-wise telemetry."
      previewCard={<LoginPreviewCard />}
    >
      <div className="flex items-center gap-3">
        <BrandLogo variant="icon" className="h-9 w-9 rounded-lg" />
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Sign in
          </h1>
          <p className="text-xs text-muted-foreground">
            Access your teams, live scoreboards, and match analytics.
          </p>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-sm font-medium text-foreground">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => handleEmailChange(e.target.value)}
            className={`w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring ${
              fieldErrors.email ? 'border-destructive focus:ring-destructive/40' : 'border-input'
            }`}
            placeholder="coach@club.com"
          />
          {fieldErrors.email ? (
            <p className="text-xs text-destructive">{fieldErrors.email}</p>
          ) : !isEmailValid ? (
            <p className="text-xs text-muted-foreground">
              Enter a valid email address to continue.
            </p>
          ) : null}
        </div>

        {isEmailValid ? (
          <>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium text-foreground">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                id="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => handlePasswordChange(e.target.value)}
                hasError={Boolean(fieldErrors.password)}
                placeholder="••••••••"
              />
              {fieldErrors.password ? (
                <p className="text-xs text-destructive">{fieldErrors.password}</p>
              ) : null}
            </div>

            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? 'Signing in...' : 'Sign in'}
            </Button>
          </>
        ) : null}
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New here?{' '}
        <Link
          href={`/signup?next=${encodeURIComponent(nextPath)}`}
          className="font-medium text-primary hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthSplitShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background p-8 text-sm text-muted-foreground">
          Loading...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
