import * as T from '@radix-ui/react-tabs'
import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/shared/utils/cn'

export const Tabs = T.Root

export const TabsList = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.List>) => (
  <T.List
    className={cn(
      'inline-flex max-w-full gap-1 overflow-x-auto rounded-lg bg-muted p-1',
      className,
    )}
    {...p}
  />
)
export const TabsTrigger = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.Trigger>) => (
  <T.Trigger
    className={cn(
      'min-h-10 whitespace-nowrap rounded-md px-4 text-sm font-semibold text-muted-foreground hover:text-foreground data-[state=active]:bg-surface data-[state=active]:text-foreground',
      className,
    )}
    {...p}
  />
)
export const TabsContent = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.Content>) => (
  <T.Content className={cn('pt-4', className)} {...p} />
)
