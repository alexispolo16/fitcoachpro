import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle } from 'lucide-react'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { useAlumnos } from '@/modules/alumnos/hooks'
import { errorMessage } from '@/shared/api/client'
import { FormField } from '@/shared/components/FormField'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input, Select } from '@/shared/components/ui/input'
import { DIAS } from '@/shared/utils/format'
import { useGuardarHorario, useHorarios, useSedes } from '../hooks'
import { horarioSchema, type HorarioFormValues } from '../schemas'
import type { Horario, HorarioInput } from '../types'
import { cruces, hayBloqueo } from '../utils'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  horario?: Horario | null
  /** Valores iniciales al crear desde una celda de la agenda */
  inicial?: Partial<HorarioInput>
  /** Si se indica, el horario es para ese alumno y no se muestra el selector */
  alumnoFijo?: { id: string; nombre: string }
}

export function HorarioDialog({ open, onOpenChange, horario, inicial, alumnoFijo }: Props) {
  const alumnos = useAlumnos({ estado: 'activo' })
  const sedes = useSedes()
  const horarios = useHorarios()
  const guardar = useGuardarHorario()
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<HorarioFormValues>({ resolver: zodResolver(horarioSchema) })

  useEffect(() => {
    if (!open) return
    reset(
      horario ?? {
        alumnoId: alumnoFijo?.id ?? '',
        sedeId: '',
        dia: 1,
        hora: '07:00',
        duracionMin: 60,
        ...inicial,
      },
    )
  }, [open, horario, inicial, alumnoFijo?.id, reset])

  const valores = useWatch({ control })
  const candidato = {
    id: horario?.id ?? '__nuevo',
    alumnoId: valores.alumnoId ?? '',
    sedeId: valores.sedeId ?? '',
    dia: Number(valores.dia),
    hora: valores.hora ?? '',
    duracionMin: Number(valores.duracionMin) || 60,
  } as Horario
  const avisos =
    candidato.alumnoId && candidato.sedeId && candidato.hora
      ? cruces(candidato, horarios.data ?? [], sedes.data ?? [])
      : []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{horario ? 'Editar horario' : 'Nuevo horario'}</DialogTitle>
          <DialogDescription>Sesión semanal fija de un alumno en una sede.</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={handleSubmit((v) => {
            if (hayBloqueo(avisos)) {
              toast.error('No se puede guardar: el alumno ya tiene otra sesión en ese horario.')
              return
            }
            guardar.mutate(
              { id: horario?.id, data: v as unknown as HorarioInput },
              {
                onSuccess: () => {
                  toast.success(horario ? 'Horario actualizado' : 'Horario creado')
                  onOpenChange(false)
                },
                onError: (e) => toast.error(errorMessage(e)),
              },
            )
          })}
        >
          {alumnoFijo ? (
            <p className="rounded-md bg-muted px-3 py-2 text-sm">
              Alumno: <strong>{alumnoFijo.nombre}</strong>
              <input type="hidden" {...register('alumnoId')} />
            </p>
          ) : (
            <FormField label="Alumno" error={errors.alumnoId?.message}>
              <Select defaultValue="" {...register('alumnoId')}>
                <option value="" disabled>
                  Elige un alumno
                </option>
                {alumnos.data?.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nombre}
                  </option>
                ))}
              </Select>
            </FormField>
          )}
          <FormField label="Sede" error={errors.sedeId?.message}>
            <Select defaultValue="" {...register('sedeId')}>
              <option value="" disabled>
                Elige una sede
              </option>
              {sedes.data?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </Select>
          </FormField>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Día" error={errors.dia?.message}>
              <Select {...register('dia')}>
                {DIAS.slice(0, horario && horario.dia > 5 ? 7 : 5).map((d, i) => (
                  <option key={d} value={i + 1}>
                    {d}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Hora" error={errors.hora?.message}>
              <Input type="time" {...register('hora')} />
            </FormField>
            <FormField label="Min." error={errors.duracionMin?.message}>
              <Input type="number" inputMode="numeric" {...register('duracionMin')} />
            </FormField>
          </div>
          {avisos.length > 0 && (
            <div
              role="alert"
              className={
                hayBloqueo(avisos)
                  ? 'flex gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm'
                  : 'flex gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm'
              }
            >
              <AlertTriangle
                className={
                  hayBloqueo(avisos)
                    ? 'mt-0.5 size-4 shrink-0 text-destructive'
                    : 'mt-0.5 size-4 shrink-0 text-warning'
                }
                aria-hidden
              />
              <ul className="space-y-1">
                {avisos.map((a) => (
                  <li key={a.mensaje}>{a.mensaje}</li>
                ))}
                {hayBloqueo(avisos) && <li className="font-semibold">No se puede guardar.</li>}
              </ul>
            </div>
          )}
          <Button
            type="submit"
            variant="accent"
            className="w-full"
            disabled={guardar.isPending || hayBloqueo(avisos)}
          >
            {guardar.isPending
              ? 'Guardando…'
              : avisos.length
                ? 'Guardar de todos modos'
                : horario
                  ? 'Guardar cambios'
                  : 'Crear horario'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
