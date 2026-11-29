import { CalendarClock, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ErrorState, ListSkeleton } from '@/shared/components/DataState'
import { Button } from '@/shared/components/ui/button'
import { DIAS } from '@/shared/utils/format'
import { useHorarios, useSedes } from '../hooks'
import { fin } from '../utils'

/** Sede(s) y horario semanal de un alumno, con acceso directo para gestionarlos. */
export function SedeHorarioResumen({ alumnoId }: { alumnoId: string }) {
  const horarios = useHorarios(alumnoId)
  const sedes = useSedes()

  if (horarios.isLoading || sedes.isLoading) return <ListSkeleton rows={2} />
  if (horarios.isError)
    return <ErrorState error={horarios.error} onRetry={() => horarios.refetch()} />

  const mios = (horarios.data ?? [])
    .filter((h) => h.alumnoId === alumnoId)
    .sort((a, b) => a.dia - b.dia || a.hora.localeCompare(b.hora))
  const idsSede = [...new Set(mios.map((h) => h.sedeId))]

  return (
    <section aria-labelledby="sede-horario" className="rounded-lg border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h2
          id="sede-horario"
          className="flex items-center gap-2 font-display text-xl font-semibold uppercase"
        >
          <CalendarClock className="size-5" aria-hidden /> Sede y horario
        </h2>
        <Button asChild variant="outline" size="sm">
          <Link to={`/app/alumnos/${alumnoId}?tab=horarios`}>
            {mios.length ? 'Gestionar' : 'Asignar'}
          </Link>
        </Button>
      </div>

      {mios.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Este alumno aún no tiene sede ni horario asignado.
        </p>
      ) : (
        <div className="mt-3 space-y-4">
          {idsSede.map((id) => {
            const sede = sedes.data?.find((s) => s.id === id)
            return (
              <div key={id}>
                <p className="flex items-start gap-1.5 text-sm font-semibold">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    {sede?.nombre ?? 'Sede'}
                    {sede && (
                      <span className="block text-xs font-normal text-muted-foreground">
                        {sede.direccion}, {sede.ciudad}
                      </span>
                    )}
                  </span>
                </p>
                <ul className="mt-1.5 divide-y rounded-md border">
                  {mios
                    .filter((h) => h.sedeId === id)
                    .map((h) => (
                      <li
                        key={h.id}
                        className="flex items-baseline justify-between gap-3 px-3 py-1.5"
                      >
                        <span className="font-display text-lg font-semibold uppercase">
                          {DIAS[h.dia - 1]}
                        </span>
                        <span className="num text-xl">
                          {h.hora}–{fin(h)}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
