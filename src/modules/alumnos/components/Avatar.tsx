import { cn } from '@/shared/utils/cn'
import { iniciales } from '@/shared/utils/format'

export function Avatar({ nombre, className }: { nombre: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-full bg-muted font-display text-lg font-semibold',
        className,
      )}
    >
      {iniciales(nombre)}
    </span>
  )
}
