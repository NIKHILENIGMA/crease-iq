import { BrandLogo } from '@/components/brand-logo';

interface WorkspaceLoaderProps {
  label?: string;
}

/** Branded full-screen workspace loader featuring the Creaze icon and precision ring animation. */
export function WorkspaceLoader({ label = 'Loading workspace...' }: WorkspaceLoaderProps) {
  return (
    <output
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center bg-background px-4"
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        {/* Soft pulsing crimson halo */}
        <span
          aria-hidden="true"
          className="absolute inset-2 animate-ping rounded-full bg-primary/15 [animation-duration:2.2s]"
        />

        {/* Precision rotating outer arc */}
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-spin rounded-full border-2 border-border border-t-primary [animation-duration:1.1s]"
        />

        {/* Elevated icon container */}
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-card shadow-sm">
          <BrandLogo variant="icon" className="h-10 w-10 rounded-lg" />
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center gap-2.5">
        <p className="font-mono text-xs font-medium uppercase tracking-widest text-muted-foreground">
          {label}
        </p>

        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:0ms]" />
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:200ms]" />
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:400ms]" />
        </div>
      </div>
    </output>
  );
}
