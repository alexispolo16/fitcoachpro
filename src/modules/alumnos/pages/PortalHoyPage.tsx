import { Dumbbell, Moon, Timer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/modules/auth/AuthContext'
import { useEjercicios, useGuardarSesion, useRutinaHoy } from '@/modules/rutinas/hooks'
import type { ItemSesion } from '@/modules/rutinas/types'
import { errorMessage } from '@/shared/api/client'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { ProgressBar } from '@/shared/components/ProgressBar'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Input } from '@/shared/components/ui/input'
import { cn } from '@/shared/utils/cn'
import { formatFecha, hoyISO, nombreDia, diaSemana } from '@/shared/utils/format'

export default function PortalHoyPage() {
  const { user } = useAuth()
  const alumnoId = user?.alumnoId
  const fecha = hoyISO()
  const query = useRutinaHoy(alumnoId, fecha)
  const ejercicios = useEjercicios()
  const guardar = useGuardarSesion(alumnoId ?? '')
  const [items, setItems] = useState<Record<string, ItemSesion>>({})

  const { dia, sesion } = query.data ?? {}
  useEffect(() => {
    setItems(Object.fromEntries((sesion?.items ?? []).map((i) => [i.ejercicioRutinaId, i])))
  }, [sesion])

  const persistir = (next: Record<string, ItemSesion>) => {
    if (!dia) return
    guardar.mutate(
      { fecha, diaRutinaId: dia.id, items: Object.values(next) },
      { onError: (e) => toast.error(errorMessage(e)) },
    )
  }

  const cambiar = (id: string, patch: Partial<ItemSesion>) => {
    const next = {
      ...items,
      [id]: { ...(items[id] ?? { ejercicioRutinaId: id, hecho: false }), ...patch },
    }
    setItems(next)
    persistir(next)
  }

  return (
    <div className="max-w-3xl">
      <p className="text-sm font-semibold text-muted-foreground">
        {nombreDia(diaSemana(fecha))} · {formatFecha(fecha)}
      </p>
      <h1 className="mb-4 font-display text-4xl font-bold uppercase leading-none">
        Tu entrenamiento de hoy
      </h1>
      <DataState
        query={query}
        isEmpty={(d) => !d.asignacion}
        empty={
          <EmptyState
            title="Aún no tienes rutina"
            description="Tu entrenador te asignará una rutina pronto."
          />
        }
      >
        {(d) =>
          !d.dia ? (
            <div className="flex flex-col items-center gap-2 rounded-lg border bg-surface px-6 py-12 text-center">
              <Moon className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-display text-2xl font-semibold">Hoy toca descansar</p>
              <p className="max-w-xs text-sm text-muted-foreground">
                No hay sesión en «{d.rutina?.nombre}» para este día. Hidrátate y duerme bien.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {(() => {
                const hechos = d.dia.ejercicios.filter((e) => items[e.id]?.hecho).length
                const pct = Math.round((hechos / d.dia.ejercicios.length) * 100)
                return (
                  <div className="rounded-lg bg-foreground p-4 text-background">
                    <p className="text-xs font-semibold opacity-70">{d.rutina?.nombre}</p>
                    <p className="font-display text-3xl font-semibold uppercase">{d.dia.nombre}</p>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex-1 [&>div]:bg-background/20">
                        <ProgressBar value={pct} label="Ejercicios completados" />
                      </div>
                      <p className="num text-2xl" aria-live="polite">
                        {hechos}/{d.dia.ejercicios.length}
                      </p>
                    </div>
                    {pct === 100 && (
                      <p className="mt-2 text-sm font-semibold">¡Sesión completa! Buen trabajo.</p>
                    )}
                  </div>
                )
              })()}
              <ul className="space-y-2">
                {d.dia.ejercicios.map((e) => {
                  const it = items[e.id]
                  const nombre =
                    ejercicios.data?.find((x) => x.id === e.ejercicioId)?.nombre ?? 'Ejercicio'
                  return (
                    <li
                      key={e.id}
                      className={cn(
                        'rounded-lg border bg-surface p-3',
                        it?.hecho && 'border-success/50 bg-success/5',
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={!!it?.hecho}
                          onCheckedChange={(c) => cambiar(e.id, { hecho: c === true })}
                          aria-label={`Marcar ${nombre} como hecho`}
                          className="mt-0.5 size-7"
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              'font-semibold',
                              it?.hecho && 'text-muted-foreground line-through',
                            )}
                          >
                            {nombre}
                          </p>
                          {e.notas && <p className="text-xs text-muted-foreground">{e.notas}</p>}
                          <p className="num mt-0.5 flex flex-wrap items-center gap-x-3 text-xl">
                            <span>
                              {e.series} × {e.repeticiones}
                            </span>
                            <span>
                              <Dumbbell className="mr-1 inline size-3.5" aria-hidden />
                              {e.cargaKg ? `${e.cargaKg} kg` : 'Libre'}
                            </span>
                            <span className="text-muted-foreground">
                              <Timer className="mr-1 inline size-3.5" aria-hidden />
                              {e.descansoSeg} s
                            </span>
                          </p>
                        </div>
                        <label className="w-24 shrink-0">
                          <span className="text-xs font-semibold text-muted-foreground">
                            Carga real
                          </span>
                          <Input
                            type="number"
                            step="0.5"
                            inputMode="decimal"
                            placeholder="kg"
                            defaultValue={it?.cargaReal ?? ''}
                            key={`${e.id}-${sesion?.id ?? 'n'}`}
                            onBlur={(ev) =>
                              ev.target.value !== '' &&
                              Number(ev.target.value) !== it?.cargaReal &&
                              cambiar(e.id, { cargaReal: Number(ev.target.value) })
                            }
                          />
                        </label>
                      </div>
                    </li>
                  )
                })}
              </ul>
              <p className="text-center text-xs text-muted-foreground" aria-live="polite">
                {guardar.isPending ? 'Guardando…' : 'Tu avance se guarda automáticamente.'}
              </p>
            </div>
          )
        }
      </DataState>
    </div>
  )
}
