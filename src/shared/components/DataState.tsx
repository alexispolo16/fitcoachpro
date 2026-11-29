import { AlertTriangle, Inbox } from 'lucide-react'
import type { ReactNode } from 'react'
import { errorMessage } from '@/shared/api/client'
import { Button } from './ui/button'
import { Skeleton } from './ui/skeleton'

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-12 text-center">
      <Inbox className="size-8 text-muted-foreground" aria-hidden />
      <p className="font-display text-xl font-semibold">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-6 py-10 text-center"
    >
      <AlertTriangle className="size-8 text-destructive" aria-hidden />
      <p className="font-display text-xl font-semibold">No pudimos cargar los datos</p>
      <p className="max-w-sm text-sm text-muted-foreground">{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-2">
          Reintentar
        </Button>
      )}
    </div>
  )
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2" role="status" aria-label="Cargando">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  )
}

interface DataStateProps<T> {
  query: { data?: T; isLoading: boolean; isError: boolean; error: unknown; refetch: () => unknown }
  isEmpty?: (data: T) => boolean
  empty: ReactNode
  skeleton?: ReactNode
  children: (data: T) => ReactNode
}

/** Resuelve los tres estados de una lista: cargando, error y vacío. */
export function DataState<T>({ query, isEmpty, empty, skeleton, children }: DataStateProps<T>) {
  if (query.isLoading) return <>{skeleton ?? <ListSkeleton />}</>
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  const data = query.data as T
  const vacio = isEmpty ? isEmpty(data) : Array.isArray(data) && data.length === 0
  return <>{vacio ? empty : children(data)}</>
}
