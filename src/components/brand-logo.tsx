import Image from 'next/image';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  /** 'responsive' shows icon on mobile/tablet (<1024px) and full logo on desktop (>=1024px). */
  variant?: 'responsive' | 'logo' | 'icon';
  className?: string;
}

/** Shared CreaseIQ brand mark switching between icon (mobile/tablet) and full logo (desktop). */
export function BrandLogo({ variant = 'responsive', className }: BrandLogoProps) {
  if (variant === 'icon') {
    return (
      <Image
        src="/brand/icon-192.svg"
        alt="CreaseIQ"
        width={36}
        height={36}
        priority
        className={cn('h-8 w-8 shrink-0 rounded-lg object-contain', className)}
      />
    );
  }

  if (variant === 'logo') {
    return (
      <Image
        src="/brand/logo.svg"
        alt="CreaseIQ"
        width={144}
        height={36}
        priority
        className={cn('h-9 w-auto shrink-0 object-contain', className)}
      />
    );
  }

  return (
    <>
      <Image
        src="/brand/icon-192.svg"
        alt="CreaseIQ"
        width={36}
        height={36}
        priority
        className={cn('h-8 w-8 shrink-0 rounded-lg object-contain lg:hidden', className)}
      />
      <Image
        src="/brand/logo.svg"
        alt="CreaseIQ"
        width={144}
        height={36}
        priority
        className={cn('hidden h-9 w-auto shrink-0 object-contain lg:block', className)}
      />
    </>
  );
}
