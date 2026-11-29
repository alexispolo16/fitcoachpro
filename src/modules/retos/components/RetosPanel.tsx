import { useState } from 'react'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { ProgresoRetoDialog } from './ProgresoRetoDialog'
import { RetoCard } from './RetoCard'
import { InsigniaGrid } from './InsigniaGrid'
import { useRetos } from '../hooks'
import type { Reto } from '../types'

/** Retos e insignias de un alumno (portal del alumno y ficha). */
export function RetosPanel({
  alumnoId,
  editable = false,
}: {
  alumnoId: string
  editable?: boolean
}) {
  const query = useRetos(alumnoId)
  const [aActualizar, setAActualizar] = useState<Reto | null>(null)
  return (
    <div className="space-y-6">
      <section>
        <h3 className="mb-2 font-display text-xl font-semibold uppercase">Retos</h3>
        <DataState
          query={query}
          empty={
            <EmptyState title="Sin retos" description="Tu entrenador te asignará retos medibles." />
          }
        >
          {(retos) => (
            <ul className="grid gap-3 sm:grid-cols-2">
              {retos.map((r) => (
                <RetoCard key={r.id} reto={r} onProgreso={editable ? setAActualizar : undefined} />
              ))}
            </ul>
          )}
        </DataState>
      </section>
      <section>
        <h3 className="mb-2 font-display text-xl font-semibold uppercase">Insignias</h3>
        <InsigniaGrid alumnoId={alumnoId} />
      </section>
      <ProgresoRetoDialog reto={aActualizar} onClose={() => setAActualizar(null)} />
    </div>
  )
}
