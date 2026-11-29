import type { HTMLAttributes } from 'react'
import { cn } from '@/shared/utils/cn'

export const Skeleton = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => (
  <div
    aria-hidden
    className={cn(
      'relative overflow-hidden rounded-md bg-muted before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_1.4s_infinite] before:bg-gradient-to-r before:from-transparent before:via-foreground/5 before:to-transparent',
      className,
    )}
    {...p}
  />
)
