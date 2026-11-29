import type { ReactNode } from 'react'
import { cn } from '@/shared/utils/cn'

interface Props {
  label: string
  value: ReactNode
  unit?: string
  hint?: ReactNode
  tone?: 'default' | 'accent'
  className?: string
}

/** Cifra protagonista: número condensado grande, unidad pequeña. */
export function Stat({ label, value, unit, hint, tone = 'default', className }: Props) {
  return (
    <div
      className={cn(
        'rounded-lg border p-4',
        tone === 'accent' ? 'border-transparent bg-accent text-accent-foreground' : 'bg-surface',
        className,
      )}
    >
      <p
        className={cn(
          'text-xs font-semibold',
          tone === 'accent' ? 'opacity-90' : 'text-muted-foreground',
        )}
      >
        {label}
      </p>
      <p className="num mt-1 text-5xl leading-none">
        {value}
        {unit && <span className="ml-1 text-lg font-medium opacity-70">{unit}</span>}
      </p>
      {hint && (
        <p
          className={cn('mt-2 text-xs', tone === 'accent' ? 'opacity-90' : 'text-muted-foreground')}
        >
          {hint}
        </p>
      )}
    </div>
  )
}
