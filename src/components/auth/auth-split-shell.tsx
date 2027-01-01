import { ArrowLeft, Shield } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';

interface AuthSplitShellProps {
  headline: string;
  subtitle: string;
  previewCard: ReactNode;
  children: ReactNode;
}

/** Shared 50/50 split-screen layout for authentication routes. */
export function AuthSplitShell({ headline, subtitle, previewCard, children }: AuthSplitShellProps) {
  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-2">
      {/* Left Matchday Dark Showcase Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-zinc-900 p-10 text-zinc-50 lg:flex xl:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#27272a_1px,transparent_1px),linear-gradient(to_bottom,#27272a_1px,transparent_1px)] bg-[size:40px_40px] opacity-40"
        />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <Shield className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <span className="font-heading text-lg font-bold tracking-tight text-white">
              CreaseIQ
            </span>
            <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-400">
              Matchday Ops
            </p>
          </div>
        </div>

        <div className="relative z-10 my-auto max-w-md space-y-6">
          <div>
            <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
              {headline}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">{subtitle}</p>
          </div>

          {previewCard}
        </div>

        <p className="relative z-10 font-mono text-xs text-zinc-500">
          © 2026 CreaseIQ • Cricket Performance Tracker &amp; Live Scorer
        </p>
      </aside>

      {/* Right Daylight Chalk Form Panel */}
      <main className="flex flex-col justify-center px-4 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 flex items-center justify-between">
            <Link
              href="/"
              className={buttonVariants({
                variant: 'ghost',
                size: 'sm',
                className: 'gap-1.5 px-2 text-muted-foreground',
              })}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Home</span>
            </Link>

            <Link href="/" className="flex items-center gap-2 lg:hidden">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Shield className="h-3.5 w-3.5" />
              </div>
              <span className="font-heading text-sm font-bold text-foreground">CreaseIQ</span>
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
