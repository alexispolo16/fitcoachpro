import * as C from '@radix-ui/react-checkbox'
import { Check } from 'lucide-react'
import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/shared/utils/cn'

export const Checkbox = ({ className, ...p }: ComponentPropsWithoutRef<typeof C.Root>) => (
  <C.Root
    className={cn(
      'grid size-6 shrink-0 place-items-center rounded-sm border-2 border-input bg-surface data-[state=checked]:border-accent data-[state=checked]:bg-accent data-[state=checked]:text-accent-foreground',
      className,
    )}
    {...p}
  >
    <C.Indicator>
      <Check className="size-4" strokeWidth={3} />
    </C.Indicator>
  </C.Root>
)
