import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand-logo';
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

        <div className="relative z-10 flex items-center">
          <Link href="/" className="inline-flex items-center">
            <BrandLogo variant="logo" />
          </Link>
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
          © 2026 • Cricket Performance Tracker &amp; Live Scorer
        </p>
      </aside>

      {/* Right Daylight Chalk Form Panel with Ghost Watermark */}
      <main className="relative flex flex-col justify-center overflow-hidden px-4 py-8 sm:px-8 lg:px-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -right-20 z-0 select-none opacity-[0.045]"
        >
          <BrandLogo variant="icon" className="h-80 w-80 rounded-3xl" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-md">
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

            <Link href="/" className="flex items-center lg:hidden">
              <BrandLogo variant="icon" className="h-7 w-7 rounded-md" />
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-card/95 p-6 shadow-[0_20px_50px_-12px_rgba(24,24,27,0.14)] backdrop-blur-xs sm:p-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
