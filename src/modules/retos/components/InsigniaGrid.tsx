import { Medal } from 'lucide-react'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { formatFecha } from '@/shared/utils/format'
import { useInsignias } from '../hooks'

export function InsigniaGrid({
  alumnoId,
  nombres,
}: {
  alumnoId?: string
  nombres?: Map<string, string>
}) {
  const query = useInsignias(alumnoId)
  return (
    <DataState
      query={query}
      empty={
        <EmptyState
          title="Sin insignias todavía"
          description="Se otorgan automáticamente al cumplir un reto."
        />
      }
    >
      {(lista) => (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {lista.map((i) => (
            <li
              key={i.id}
              className="flex flex-col items-center gap-2 rounded-lg border bg-surface p-4 text-center"
            >
              <span className="grid size-14 place-items-center rounded-full bg-accent text-accent-foreground">
                <Medal className="size-7" aria-hidden />
              </span>
              <p className="font-display text-lg font-semibold leading-tight">{i.titulo}</p>
              {nombres && (
                <p className="text-xs font-semibold text-muted-foreground">
                  {nombres.get(i.alumnoId)}
                </p>
              )}
              <p className="text-xs text-muted-foreground">{formatFecha(i.obtenidaEn)}</p>
            </li>
          ))}
        </ul>
      )}
    </DataState>
  )
}
