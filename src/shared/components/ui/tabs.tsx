import * as T from '@radix-ui/react-tabs'
import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/shared/utils/cn'

export const Tabs = T.Root

export const TabsList = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.List>) => (
  <T.List className={cn('flex gap-1 overflow-x-auto border-b', className)} {...p} />
)
export const TabsTrigger = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.Trigger>) => (
  <T.Trigger
    className={cn(
      '-mb-px min-h-11 whitespace-nowrap border-b-2 border-transparent px-3 text-sm font-semibold text-muted-foreground hover:text-foreground data-[state=active]:border-accent data-[state=active]:text-foreground',
      className,
    )}
    {...p}
  />
)
export const TabsContent = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.Content>) => (
  <T.Content className={cn('pt-4', className)} {...p} />
)
