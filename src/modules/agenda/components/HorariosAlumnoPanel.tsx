import { AlertTriangle, Clock, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { Button } from '@/shared/components/ui/button'
import { DIAS } from '@/shared/utils/format'
import { useEliminarHorario, useHorarios, useSedes } from '../hooks'
import type { Horario } from '../types'
import { crucesPorHorario, fin } from '../utils'
import { AsignarHorariosDialog } from './AsignarHorariosDialog'
import { HorarioDialog } from './HorarioDialog'

interface Props {
  alumno: { id: string; nombre: string }
  /** false en el portal del alumno: solo lectura */
  editable?: boolean
}

/** Horarios semanales de un alumno: el entrenador los asigna aquí; el alumno solo los ve. */
export function HorariosAlumnoPanel({ alumno, editable = true }: Props) {
  const todos = useHorarios(editable ? undefined : alumno.id)
  const sedes = useSedes()
  const eliminar = useEliminarHorario()
  const [asignando, setAsignando] = useState(false)
  const [editando, setEditando] = useState<Horario | null>(null)
  const [aBorrar, setABorrar] = useState<Horario | null>(null)

  const cruzados = useMemo(
    () => crucesPorHorario(todos.data ?? [], sedes.data ?? []),
    [todos.data, sedes.data],
  )
  const sede = (id: string) => sedes.data?.find((s) => s.id === id)
  const sinSedes = editable && sedes.isSuccess && sedes.data.length === 0

  const nuevo = editable && (
    <Button variant="accent" onClick={() => setAsignando(true)} disabled={sinSedes}>
      <Plus className="size-4" /> Asignar horario
    </Button>
  )

  return (
    <>
      {sinSedes && (
        <p className="mb-3 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
          Primero crea una sede para poder asignar horarios.{' '}
          <Link to="/app/sedes" className="font-semibold underline">
            Ir a Sedes
          </Link>
        </p>
      )}
      <DataState
        query={todos}
        isEmpty={(d) => d.filter((h) => h.alumnoId === alumno.id).length === 0}
        empty={
          <EmptyState
            title="Sin horarios asignados"
            description={
              editable
                ? 'Asigna los días, la hora y la sede de sus sesiones semanales.'
                : 'Tu entrenador aún no te asignó un horario.'
            }
            action={nuevo || undefined}
          />
        }
      >
        {(lista) => {
          const mios = lista
            .filter((h) => h.alumnoId === alumno.id)
            .sort((a, b) => a.dia - b.dia || a.hora.localeCompare(b.hora))
          return (
            <div className="space-y-4">
              {nuevo && <div className="flex justify-end">{nuevo}</div>}
              <ul className="divide-y rounded-lg border bg-surface">
                {mios.map((h) => {
                  const c = cruzados.get(h.id)
                  const s = sede(h.sedeId)
                  return (
                    <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3">
                      <p className="w-28 font-display text-xl font-semibold uppercase">
                        {DIAS[h.dia - 1]}
                      </p>
                      <p className="num flex items-center gap-1.5 text-2xl">
                        <Clock className="size-4" aria-hidden />
                        {h.hora}–{fin(h)}
                      </p>
                      <p className="flex min-w-0 flex-1 items-center gap-1.5 text-sm text-muted-foreground">
                        <MapPin className="size-4 shrink-0" aria-hidden />
                        <span className="truncate">{s ? `${s.nombre} · ${s.ciudad}` : 'Sede'}</span>
                      </p>
                      {c && editable && (
                        <span
                          className="flex items-center gap-1 text-xs font-semibold text-warning"
                          title={c.map((x) => x.mensaje).join(' ')}
                        >
                          <AlertTriangle className="size-4" aria-hidden /> Cruce
                        </span>
                      )}
                      {editable && (
                        <div className="flex">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Editar horario del ${DIAS[h.dia - 1]}`}
                            onClick={() => setEditando(h)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Eliminar horario del ${DIAS[h.dia - 1]}`}
                            onClick={() => setABorrar(h)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
              {editable && (
                <p className="text-xs text-muted-foreground">
                  La asistencia de cada sesión se registra en{' '}
                  <Link to="/app/agenda" className="font-semibold underline">
                    Agenda
                  </Link>
                  .
                </p>
              )}
            </div>
          )
        }}
      </DataState>

      {editable && (
        <>
          <AsignarHorariosDialog open={asignando} onOpenChange={setAsignando} alumnoFijo={alumno} />
          <HorarioDialog
            open={!!editando}
            onOpenChange={(o) => !o && setEditando(null)}
            horario={editando}
            alumnoFijo={alumno}
          />
          <ConfirmDialog
            open={!!aBorrar}
            onOpenChange={(o) => !o && setABorrar(null)}
            title="¿Eliminar este horario?"
            description="Se borrará la sesión semanal y sus asistencias registradas."
            confirmLabel="Eliminar"
            destructive
            loading={eliminar.isPending}
            onConfirm={() =>
              aBorrar &&
              eliminar.mutate(aBorrar.id, {
                onSuccess: () => {
                  toast.success('Horario eliminado')
                  setABorrar(null)
                },
                onError: (e) => toast.error(errorMessage(e)),
              })
            }
          />
        </>
      )}
    </>
  )
}
