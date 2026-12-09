import { AlertTriangle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useAlumnos } from '@/modules/alumnos/hooks'
import { errorMessage } from '@/shared/api/client'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input, Select } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { cn } from '@/shared/utils/cn'
import { DIAS_LABORALES } from '@/shared/utils/format'
import { useGuardarHorario, useHorarios, useSedes } from '../hooks'
import { cruces, hayBloqueo, validarAsignacion, type FilaDia } from '../utils'
import type { Horario } from '../types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  alumnoFijo?: { id: string; nombre: string }
}

const filasIniciales = (): FilaDia[] =>
  DIAS_LABORALES.map((_, i) => ({ dia: i + 1, activo: false, hora: '', sedeId: '' }))

const PRESETS: Array<{ label: string; dias: number[] }> = [
  { label: 'Lunes a viernes', dias: [1, 2, 3, 4, 5] },
  { label: 'Lun · Mié · Vie', dias: [1, 3, 5] },
  { label: 'Mar · Jue', dias: [2, 4] },
]

/**
 * Asigna de una vez los días de la semana laboral de un alumno. Hay una hora y una sede
 * generales; cada día puede tener su propia hora (y sede) cuando el alumno viene distinto.
 */
export function AsignarHorariosDialog({ open, onOpenChange, alumnoFijo }: Props) {
  const alumnos = useAlumnos({ estado: 'activo' })
  const sedes = useSedes()
  const existentes = useHorarios()
  const guardar = useGuardarHorario()

  const [alumnoIds, setAlumnoIds] = useState<string[]>(alumnoFijo ? [alumnoFijo.id] : [])
  const [sedeId, setSedeId] = useState('')
  const [hora, setHora] = useState('07:00')
  const [duracionMin, setDuracionMin] = useState(60)
  const [filas, setFilas] = useState<FilaDia[]>(filasIniciales)
  const [enviando, setEnviando] = useState(false)
  const [errores, setErrores] = useState<string[]>([])

  // Reinicia el formulario cada vez que se abre.
  const [abiertoAntes, setAbiertoAntes] = useState(false)
  if (open !== abiertoAntes) {
    setAbiertoAntes(open)
    if (open) {
      setAlumnoIds(alumnoFijo ? [alumnoFijo.id] : [])
      setSedeId(sedes.data?.length === 1 ? sedes.data[0].id : '')
      setHora('07:00')
      setDuracionMin(60)
      setFilas(filasIniciales())
      setErrores([])
    }
  }

  const cambiar = (dia: number, patch: Partial<FilaDia>) => {
    setErrores([])
    setFilas((fs) => fs.map((f) => (f.dia === dia ? { ...f, ...patch } : f)))
  }

  const candidatos: Horario[] = useMemo(
    () =>
      filas
        .filter((f) => f.activo)
        .flatMap((f) =>
          alumnoIds.map((alumnoId) => ({
            id: `__n${f.dia}-${alumnoId}`,
            alumnoId,
            sedeId: f.sedeId || sedeId,
            dia: f.dia,
            hora: f.hora || hora,
            duracionMin,
          })),
        ),
    [filas, alumnoIds, sedeId, hora, duracionMin],
  )

  const nombreDe = (id: string) => alumnos.data?.find((a) => a.id === id)?.nombre ?? ''
  const avisos = (dia: number) =>
    candidatos
      .filter((c) => c.dia === dia && c.sedeId && c.alumnoId)
      .flatMap((c) => {
        const resto = (existentes.data ?? []).filter(
          (h) => !(h.alumnoId === c.alumnoId && h.dia === c.dia && h.hora === c.hora),
        )
        const lista = cruces(
          c,
          [...resto, ...candidatos.filter((x) => x.id !== c.id)],
          sedes.data ?? [],
        )
        return alumnoIds.length > 1
          ? lista.map((x) => ({ ...x, mensaje: `${nombreDe(c.alumnoId)}: ${x.mensaje}` }))
          : lista
      })
  const hayCruces = candidatos.some((c) => avisos(c.dia).length > 0)
  const hayBloqueos = filas.some((f) => f.activo && hayBloqueo(avisos(f.dia)))

  const enviar = async () => {
    const err = validarAsignacion({
      alumnoId: alumnoIds[0] ?? '',
      sedeId,
      hora,
      duracionMin,
      filas,
    })
    if (hayBloqueos)
      err.push('No se puede guardar: un alumno ya tiene otra sesión que se solapa con esa hora.')
    setErrores(err)
    if (err.length) return
    setEnviando(true)
    try {
      await Promise.all(
        candidatos.map((c) =>
          guardar.mutateAsync({
            data: {
              alumnoId: c.alumnoId,
              sedeId: c.sedeId,
              dia: c.dia,
              hora: c.hora,
              duracionMin: c.duracionMin,
            },
          }),
        ),
      )
      toast.success(
        candidatos.length === 1 ? 'Horario asignado' : `${candidatos.length} horarios asignados`,
      )
      onOpenChange(false)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setEnviando(false)
    }
  }

  const activos = filas.filter((f) => f.activo).length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Asignar horario</DialogTitle>
          <DialogDescription>
            Marca los días de lunes a viernes. Si un día es a otra hora, cámbiala en su fila.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {alumnoFijo ? (
            <p className="rounded-md bg-muted px-3 py-2 text-sm">
              Alumno: <strong>{alumnoFijo.nombre}</strong>
            </p>
          ) : (
            <fieldset className="space-y-1.5">
              <legend className="flex w-full items-center justify-between text-sm font-medium">
                <span>
                  Alumnos <span className="num text-muted-foreground">({alumnoIds.length})</span>
                  <span className="ml-1 text-xs font-normal text-muted-foreground">
                    · elige varios para un grupo
                  </span>
                </span>
                <button
                  type="button"
                  className="text-xs font-semibold underline"
                  onClick={() => {
                    setErrores([])
                    setAlumnoIds(
                      alumnoIds.length === (alumnos.data?.length ?? 0)
                        ? []
                        : (alumnos.data ?? []).map((a) => a.id),
                    )
                  }}
                >
                  {alumnoIds.length === (alumnos.data?.length ?? 0) ? 'Ninguno' : 'Todos'}
                </button>
              </legend>
              <ul className="max-h-40 divide-y overflow-y-auto rounded-lg border">
                {alumnos.data?.map((a) => (
                  <li key={a.id}>
                    <label className="flex min-h-10 cursor-pointer items-center gap-3 px-3 text-sm">
                      <Checkbox
                        checked={alumnoIds.includes(a.id)}
                        onCheckedChange={(c) => {
                          setErrores([])
                          setAlumnoIds((ids) =>
                            c === true ? [...ids, a.id] : ids.filter((x) => x !== a.id),
                          )
                        }}
                      />
                      {a.nombre}
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          )}

          <div className="grid grid-cols-[1fr_8.5rem_5.5rem] gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="mh-sede">Sede</Label>
              <Select id="mh-sede" value={sedeId} onChange={(e) => setSedeId(e.target.value)}>
                <option value="">Elige una sede</option>
                {sedes.data?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mh-hora">Hora general</Label>
              <Input
                id="mh-hora"
                type="time"
                value={hora}
                onChange={(e) => setHora(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mh-min">Minutos</Label>
              <Input
                id="mh-min"
                type="number"
                inputMode="numeric"
                value={duracionMin}
                onChange={(e) => setDuracionMin(Number(e.target.value))}
              />
            </div>
          </div>

          <fieldset>
            <legend className="mb-2 flex w-full flex-wrap items-center justify-between gap-2 text-sm font-medium">
              <span>
                Días <span className="num text-muted-foreground">({activos})</span>
              </span>
              <span className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <Button
                    key={p.label}
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setErrores([])
                      setFilas((fs) => fs.map((f) => ({ ...f, activo: p.dias.includes(f.dia) })))
                    }}
                  >
                    {p.label}
                  </Button>
                ))}
              </span>
            </legend>
            <ul className="divide-y rounded-lg border">
              {filas.map((f) => {
                const nombre = DIAS_LABORALES[f.dia - 1]
                const a = avisos(f.dia)
                const distinto =
                  f.activo && ((f.hora && f.hora !== hora) || (f.sedeId && f.sedeId !== sedeId))
                return (
                  <li key={f.dia} className={cn('px-3 py-2', f.activo && 'bg-muted/40')}>
                    <div className="grid grid-cols-[1fr_8.5rem] items-center gap-2 sm:grid-cols-[8rem_8.5rem_1fr]">
                      <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm font-semibold">
                        <Checkbox
                          checked={f.activo}
                          onCheckedChange={(c) => cambiar(f.dia, { activo: c === true })}
                        />
                        {nombre}
                      </label>
                      <Input
                        type="time"
                        className="px-2"
                        aria-label={`Hora del ${nombre.toLowerCase()}`}
                        disabled={!f.activo}
                        value={f.hora || hora}
                        onChange={(e) =>
                          cambiar(f.dia, { hora: e.target.value === hora ? '' : e.target.value })
                        }
                      />
                      <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                        {f.activo && (
                          <Select
                            aria-label={`Sede del ${nombre.toLowerCase()}`}
                            className="h-9 text-xs"
                            value={f.sedeId || sedeId}
                            onChange={(e) =>
                              cambiar(f.dia, {
                                sedeId: e.target.value === sedeId ? '' : e.target.value,
                              })
                            }
                          >
                            <option value="">Sede</option>
                            {sedes.data?.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.nombre}
                              </option>
                            ))}
                          </Select>
                        )}
                        {distinto && (
                          <span className="shrink-0 rounded-sm bg-accent px-1.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                            Distinto
                          </span>
                        )}
                      </div>
                    </div>
                    {a.length > 0 && (
                      <p
                        className={cn(
                          'mt-1.5 flex gap-1.5 text-xs',
                          hayBloqueo(a) ? 'text-destructive' : 'text-warning',
                        )}
                      >
                        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                        {a.map((x) => x.mensaje).join(' ')}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          </fieldset>

          {errores.length > 0 && (
            <ul
              role="alert"
              className="list-disc space-y-1 rounded-md bg-destructive/10 p-3 pl-7 text-sm font-medium text-destructive"
            >
              {errores.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}

          <Button
            variant="accent"
            className="w-full"
            onClick={enviar}
            disabled={enviando || hayBloqueos}
          >
            {enviando
              ? 'Asignando…'
              : hayCruces
                ? 'Asignar de todos modos'
                : `Asignar ${activos || ''} ${activos === 1 ? 'día' : 'días'}`.replace('  ', ' ')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
