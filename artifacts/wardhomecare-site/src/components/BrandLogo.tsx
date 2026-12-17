import { cn } from '@/lib/utils';
import { BRAND } from '@/lib/brand';

export function BrandLogo({
  className,
  markClassName,
  wordmark = false,
  priority = false,
  plate = false,
}: {
  className?: string;
  markClassName?: string;
  wordmark?: boolean;
  priority?: boolean;
  /** Light plate so the navy lettering stays clear on a dark background. */
  plate?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center',
        plate && 'rounded-2xl bg-ivory px-3.5 py-2 shadow-[0_14px_36px_rgba(0,0,0,0.28)]',
        className,
      )}
    >
      <picture>
        <source srcSet="/images/brand/logo.webp?v=3" type="image/webp" />
        <img
          src="/images/brand/logo.png?v=3"
          alt=""
          width={791}
          height={437}
          className={cn(
            'h-11 w-auto object-contain sm:h-12',
            !plate && '[filter:drop-shadow(0_8px_16px_rgba(18,17,15,0.16))]',
            markClassName,
          )}
          decoding="async"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          draggable={false}
        />
      </picture>
      {wordmark ? (
        <span className="ml-2.5 font-serif text-2xl italic tracking-tight sm:text-3xl">{BRAND.shortName}</span>
      ) : null}
      <span className="sr-only">{BRAND.displayName}</span>
    </span>
  );
}
