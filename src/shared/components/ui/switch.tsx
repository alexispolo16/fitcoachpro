import * as S from '@radix-ui/react-switch'
import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/shared/utils/cn'

export const Switch = ({ className, ...p }: ComponentPropsWithoutRef<typeof S.Root>) => (
  <S.Root
    className={cn(
      'relative h-6 w-11 shrink-0 rounded-full bg-input transition-colors data-[state=checked]:bg-success',
      className,
    )}
    {...p}
  >
    <S.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-[22px]" />
  </S.Root>
)
