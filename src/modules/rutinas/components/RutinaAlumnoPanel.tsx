import { Link } from 'react-router-dom'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { Button } from '@/shared/components/ui/button'
import { formatFecha, hoyISO } from '@/shared/utils/format'
import { useAsignaciones, useRutina, useRutinas } from '../hooks'
import { RutinaDiasView } from './RutinaDiasView'

function Vigente({ rutinaId }: { rutinaId: string }) {
  const q = useRutina(rutinaId)
  return (
    <DataState query={q} empty={null}>
      {(r) => <RutinaDiasView dias={r.dias} />}
    </DataState>
  )
}

export function RutinaAlumnoPanel({ alumnoId }: { alumnoId: string }) {
  const asignaciones = useAsignaciones(alumnoId)
  const rutinas = useRutinas()
  const hoy = hoyISO()
  return (
    <DataState
      query={asignaciones}
      empty={
        <EmptyState
          title="Sin rutina asignada"
          description="Asigna una rutina desde la sección Rutinas."
          action={
            <Button asChild variant="accent">
              <Link to="/app/rutinas">Ir a Rutinas</Link>
            </Button>
          }
        />
      }
    >
      {(lista) => {
        const ordenadas = [...lista].sort((a, b) => b.desde.localeCompare(a.desde))
        const vigente = ordenadas.find((a) => a.desde <= hoy && a.hasta >= hoy)
        const nombre = (id: string) => rutinas.data?.find((r) => r.id === id)?.nombre ?? 'Rutina'
        return (
          <div className="space-y-4">
            <ul className="divide-y rounded-lg border bg-surface">
              {ordenadas.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                  <span className="font-semibold">{nombre(a.rutinaId)}</span>
                  <span className="num text-base">
                    {formatFecha(a.desde)} – {formatFecha(a.hasta)}
                    {a === vigente && (
                      <span className="ml-2 rounded-sm bg-success/15 px-1.5 py-0.5 font-sans text-xs font-semibold text-success">
                        Vigente
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {vigente ? (
              <Vigente rutinaId={vigente.rutinaId} />
            ) : (
              <p className="text-sm text-muted-foreground">No hay una rutina vigente hoy.</p>
            )}
          </div>
        )
      }}
    </DataState>
  )
}
