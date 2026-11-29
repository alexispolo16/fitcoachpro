import { cn } from '@/shared/utils/cn'

/** Signo de marca: tres placas apiladas (larga, corta, larga en rojo). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7', className)} aria-hidden>
      <rect x="3" y="6" width="26" height="5" rx="1.5" className="fill-foreground" />
      <rect x="3" y="14" width="18" height="5" rx="1.5" className="fill-foreground" />
      <rect x="3" y="22" width="26" height="5" rx="1.5" className="fill-accent" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark />
      <span className="font-display text-xl font-bold uppercase tracking-wide">
        FitCoach <span className="text-accent">Pro</span>
      </span>
    </span>
  )
}
