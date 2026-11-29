import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useAlumnos } from '@/modules/alumnos/hooks'
import { errorMessage } from '@/shared/api/client'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { DataState } from '@/shared/components/DataState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { cn } from '@/shared/utils/cn'
import {
  addDays,
  DIAS_LABORALES,
  formatFecha,
  formatMes,
  hoyISO,
  inicioSemana,
} from '@/shared/utils/format'
import { porcentajeAsistencia } from '@/shared/utils/health'
import { AsignarHorariosDialog } from '../components/AsignarHorariosDialog'
import { HorarioDialog } from '../components/HorarioDialog'
import {
  useAsistencias,
  useEliminarHorario,
  useHorarios,
  useRegistrarAsistencia,
  useSedes,
} from '../hooks'
import { crucesPorHorario, fin } from '../utils'
import { ESTADOS_ASISTENCIA, type EstadoAsistencia, type Horario } from '../types'

const ESTADO_STYLE: Record<EstadoAsistencia, string> = {
  asistio: 'bg-success/15 text-success',
  falto: 'bg-destructive/15 text-destructive',
  justifico: 'bg-warning/15 text-warning',
}

export default function AgendaPage() {
  const [lunes, setLunes] = useState(() => inicioSemana(hoyISO()))
  const viernes = addDays(lunes, 4)
  const domingo = addDays(lunes, 6)
  const mes = lunes.slice(0, 7)
  const primeroMes = `${mes}-01`
  const ultimoMes = (() => {
    const [y, m] = mes.split('-').map(Number)
    return `${mes}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`
  })()

  const horarios = useHorarios()
  const sedes = useSedes()
  const alumnos = useAlumnos()
  const semana = useAsistencias({ desde: lunes, hasta: domingo })
  const delMes = useAsistencias({ desde: primeroMes, hasta: ultimoMes })
  const registrar = useRegistrarAsistencia()
  const eliminar = useEliminarHorario()

  const [asignando, setAsignando] = useState(false)
  const [editando, setEditando] = useState<Horario | null>(null)
  const [asistir, setAsistir] = useState<Horario | null>(null)
  const [aBorrar, setABorrar] = useState<Horario | null>(null)

  const cruzados = useMemo(
    () => crucesPorHorario(horarios.data ?? [], sedes.data ?? []),
    [horarios.data, sedes.data],
  )
  const nombreAlumno = (id: string) => alumnos.data?.find((a) => a.id === id)?.nombre ?? 'Alumno'
  const nombreSede = (id: string) => sedes.data?.find((s) => s.id === id)?.nombre ?? 'Sede'
  const estadoDe = (h: Horario, fecha: string) =>
    semana.data?.find((a) => a.horarioId === h.id && a.fecha === fecha)?.estado

  const marcar = (h: Horario, estado: EstadoAsistencia) =>
    registrar.mutate(
      { horarioId: h.id, alumnoId: h.alumnoId, fecha: addDays(lunes, h.dia - 1), estado },
      {
        onSuccess: () => {
          toast.success(`${nombreAlumno(h.alumnoId)}: ${ESTADOS_ASISTENCIA[estado].toLowerCase()}`)
          setAsistir(null)
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    )

  const resumen = useMemo(() => {
    const porAlumno = new Map<string, EstadoAsistencia[]>()
    delMes.data?.forEach((a) =>
      porAlumno.set(a.alumnoId, [...(porAlumno.get(a.alumnoId) ?? []), a.estado]),
    )
    return [...porAlumno.entries()]
      .map(([id, estados]) => ({ id, pct: porcentajeAsistencia(estados), total: estados.length }))
      .sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1))
  }, [delMes.data])

  const totalCruces = cruzados.size

  return (
    <>
      <PageHeader
        title="Agenda"
        description="Horarios semanales y registro de asistencia."
        actions={
          <Button variant="accent" onClick={() => setAsignando(true)}>
            <Plus className="size-4" /> Asignar horario
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            aria-label="Semana anterior"
            onClick={() => setLunes(addDays(lunes, -7))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="outline" onClick={() => setLunes(inicioSemana(hoyISO()))}>
            Hoy
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Semana siguiente"
            onClick={() => setLunes(addDays(lunes, 7))}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <p className="num text-2xl">
          {formatFecha(lunes)} – {formatFecha(viernes)}
        </p>
      </div>

      {totalCruces > 0 && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-3 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          <p>
            <strong>
              {totalCruces} {totalCruces === 1 ? 'horario tiene' : 'horarios tienen'} cruces.
            </strong>{' '}
            Están marcados con ⚠ en la agenda.
          </p>
        </div>
      )}

      <DataState
        query={horarios}
        empty={
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            Aún no hay horarios. Crea el primero con «Nuevo horario».
          </p>
        }
      >
        {(lista) => (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            {DIAS_LABORALES.map((nombre, i) => {
              const dia = i + 1
              const fecha = addDays(lunes, i)
              const hoy = fecha === hoyISO()
              const delDia = lista
                .filter((h) => h.dia === dia)
                .sort((a, b) => a.hora.localeCompare(b.hora))
              return (
                <section
                  key={nombre}
                  aria-label={nombre}
                  className={cn('rounded-lg border bg-surface', hoy && 'ring-2 ring-accent')}
                >
                  <h2 className="flex items-baseline justify-between border-b px-3 py-2">
                    <span className="font-display text-lg font-semibold uppercase">{nombre}</span>
                    <span className="num text-sm text-muted-foreground">
                      {formatFecha(fecha).slice(0, 5)}
                    </span>
                  </h2>
                  <ul className="space-y-1.5 p-2">
                    {delDia.length === 0 && (
                      <li className="px-1 py-3 text-center text-xs text-muted-foreground">
                        Sin sesiones
                      </li>
                    )}
                    {delDia.map((h) => {
                      const estado = estadoDe(h, fecha)
                      const c = cruzados.get(h.id)
                      return (
                        <li key={h.id}>
                          <button
                            type="button"
                            onClick={() => setAsistir(h)}
                            title={c?.map((x) => x.mensaje).join(' ')}
                            className={cn(
                              'w-full rounded-md border p-2 text-left hover:bg-muted/60',
                              c && 'border-warning/60',
                            )}
                          >
                            <span className="flex items-center justify-between gap-1">
                              <span className="num flex items-center gap-1 whitespace-nowrap text-lg">
                                <Clock className="size-3.5" aria-hidden />
                                {h.hora}–{fin(h)}
                              </span>
                              {c && (
                                <AlertTriangle
                                  className="size-4 text-warning"
                                  aria-label="Horario con cruce"
                                />
                              )}
                            </span>
                            <span className="block truncate text-sm font-semibold">
                              {nombreAlumno(h.alumnoId)}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {nombreSede(h.sedeId)}
                            </span>
                            {estado && (
                              <Badge className={cn('mt-1', ESTADO_STYLE[estado])}>
                                {ESTADOS_ASISTENCIA[estado]}
                              </Badge>
                            )}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )
            })}
          </div>
        )}
      </DataState>

      <section className="mt-8" aria-labelledby="asis-mes">
        <h2 id="asis-mes" className="font-display text-2xl font-semibold uppercase">
          Asistencia de {formatMes(mes)}
        </h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Asistió ÷ (asistió + faltó). Las ausencias justificadas no penalizan.
        </p>
        <DataState
          query={delMes}
          isEmpty={() => resumen.length === 0}
          empty={
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              Aún no hay asistencias registradas este mes.
            </p>
          }
        >
          {() => (
            <ul className="divide-y rounded-lg border bg-surface">
              {resumen.map((r) => (
                <li key={r.id} className="flex items-center gap-3 p-3">
                  <span className="min-w-0 flex-1 truncate font-medium">{nombreAlumno(r.id)}</span>
                  <span className="text-xs text-muted-foreground">{r.total} sesiones</span>
                  <span className="num w-16 text-right text-3xl">
                    {r.pct ?? '—'}
                    {r.pct != null && <span className="font-sans text-sm">%</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DataState>
      </section>

      <Dialog open={!!asistir} onOpenChange={(o) => !o && setAsistir(null)}>
        <DialogContent>
          {asistir && (
            <>
              <DialogHeader>
                <DialogTitle>{nombreAlumno(asistir.alumnoId)}</DialogTitle>
                <DialogDescription>
                  {DIAS_LABORALES[asistir.dia - 1] ?? 'Fin de semana'}{' '}
                  {formatFecha(addDays(lunes, asistir.dia - 1))} · {asistir.hora} ·{' '}
                  {nombreSede(asistir.sedeId)}
                </DialogDescription>
              </DialogHeader>
              {cruzados.get(asistir.id)?.map((c) => (
                <p key={c.mensaje} className="mb-2 flex gap-2 text-sm text-warning">
                  <AlertTriangle className="size-4 shrink-0" aria-hidden />
                  {c.mensaje}
                </p>
              ))}
              <p className="mb-2 text-sm font-semibold">Registrar asistencia</p>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(ESTADOS_ASISTENCIA) as EstadoAsistencia[]).map((e) => (
                  <Button
                    key={e}
                    variant={
                      estadoDe(asistir, addDays(lunes, asistir.dia - 1)) === e
                        ? 'default'
                        : 'outline'
                    }
                    disabled={registrar.isPending}
                    onClick={() => marcar(asistir, e)}
                  >
                    {e === 'asistio' ? (
                      <Check className="size-4" />
                    ) : e === 'falto' ? (
                      <X className="size-4" />
                    ) : null}
                    {ESTADOS_ASISTENCIA[e]}
                  </Button>
                ))}
              </div>
              <div className="mt-5 flex justify-between border-t pt-4">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setABorrar(asistir)
                    setAsistir(null)
                  }}
                >
                  <Trash2 className="size-4" /> Eliminar horario
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditando(asistir)
                    setAsistir(null)
                  }}
                >
                  <Pencil className="size-4" /> Editar
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AsignarHorariosDialog open={asignando} onOpenChange={setAsignando} />
      <HorarioDialog
        open={!!editando}
        onOpenChange={(o) => !o && setEditando(null)}
        horario={editando}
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
  )
}
