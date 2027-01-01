'use client';

import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { PasswordInput } from '@/components/auth/password-input';
import { BrandLogo } from '@/components/brand-logo';
import { Button } from '@/components/ui/button';
import { signUp } from '@/lib/auth-client';
import { type SignupInput, signupSchema } from '@/lib/validators/auth';

type SignupErrors = Partial<Record<keyof SignupInput, string>>;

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

  const [values, setValues] = useState<SignupInput>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState<SignupErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function updateField<K extends keyof SignupInput>(field: K, value: SignupInput[K]) {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);

    if (fieldErrors[field]) {
      const singleFieldSchema = signupSchema.shape[field];
      const check = singleFieldSchema.safeParse(value);
      setFieldErrors((prev) => ({
        ...prev,
        [field]: check.success ? undefined : check.error.issues[0]?.message,
      }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = signupSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: SignupErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof SignupInput;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setPending(true);
    try {
      const fullName = `${parsed.data.firstName} ${parsed.data.lastName}`.trim();
      const result = await signUp.email({
        name: fullName,
        email: parsed.data.email,
        password: parsed.data.password,
      });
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
      <div className="flex items-center gap-3">
        <BrandLogo variant="icon" className="h-9 w-9 rounded-lg" />
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Create your account
          </h1>
          <p className="text-xs text-muted-foreground">
            Set up your coach profile or join an existing cricket squad.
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
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="firstName" className="text-sm font-medium text-foreground">
              First name
            </label>
            <input
              id="firstName"
              type="text"
              autoComplete="given-name"
              value={values.firstName}
              onChange={(e) => updateField('firstName', e.target.value)}
              className={`w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring ${
                fieldErrors.firstName
                  ? 'border-destructive focus:ring-destructive/40'
                  : 'border-input'
              }`}
              placeholder="Rahul"
            />
            {fieldErrors.firstName ? (
              <p className="text-xs text-destructive">{fieldErrors.firstName}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lastName" className="text-sm font-medium text-foreground">
              Last name
            </label>
            <input
              id="lastName"
              type="text"
              autoComplete="family-name"
              value={values.lastName}
              onChange={(e) => updateField('lastName', e.target.value)}
              className={`w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring ${
                fieldErrors.lastName
                  ? 'border-destructive focus:ring-destructive/40'
                  : 'border-input'
              }`}
              placeholder="Dravid"
            />
            {fieldErrors.lastName ? (
              <p className="text-xs text-destructive">{fieldErrors.lastName}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="text-sm font-medium text-foreground">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(e) => updateField('email', e.target.value)}
            className={`w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring ${
              fieldErrors.email ? 'border-destructive focus:ring-destructive/40' : 'border-input'
            }`}
            placeholder="rahul@club.com"
          />
          {fieldErrors.email ? (
            <p className="text-xs text-destructive">{fieldErrors.email}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-sm font-medium text-foreground">
            Password
          </label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            value={values.password}
            onChange={(e) => updateField('password', e.target.value)}
            hasError={Boolean(fieldErrors.password)}
            placeholder="At least 8 characters"
          />
          {fieldErrors.password ? (
            <p className="text-xs text-destructive">{fieldErrors.password}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              8+ chars with uppercase, lowercase, number, and special character (no ^, (, )).
            </p>
          )}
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
