import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { useAlumnos } from '@/modules/alumnos/hooks'
import { errorMessage } from '@/shared/api/client'
import { ListSkeleton } from '@/shared/components/DataState'
import { FormField } from '@/shared/components/FormField'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { addDays, hoyISO } from '@/shared/utils/format'
import { useAsignarRutina } from '../hooks'
import { asignarSchema, type AsignarFormValues } from '../schemas'
import type { Rutina } from '../types'

interface Props {
  rutina: Rutina | null
  onClose: () => void
}

export function AsignarDialog({ rutina, onClose }: Props) {
  const alumnos = useAlumnos({ estado: 'activo' })
  const asignar = useAsignarRutina(rutina?.id ?? '')
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AsignarFormValues>({
    resolver: zodResolver(asignarSchema),
    defaultValues: { alumnoIds: [], desde: hoyISO(), hasta: addDays(hoyISO(), 30) },
  })

  useEffect(() => {
    if (rutina) reset({ alumnoIds: [], desde: hoyISO(), hasta: addDays(hoyISO(), 30) })
  }, [rutina, reset])

  return (
    <Dialog open={!!rutina} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Asignar «{rutina?.nombre}»</DialogTitle>
          <DialogDescription>
            Reemplaza la rutina vigente de cada alumno en ese rango de fechas.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={handleSubmit((v) =>
            asignar.mutate(v, {
              onSuccess: (r) => {
                toast.success(
                  `Rutina asignada a ${r.length} ${r.length === 1 ? 'alumno' : 'alumnos'}`,
                )
                onClose()
              },
              onError: (e) => toast.error(errorMessage(e)),
            }),
          )}
        >
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Desde" error={errors.desde?.message}>
              <Input type="date" {...register('desde')} />
            </FormField>
            <FormField label="Hasta" error={errors.hasta?.message}>
              <Input type="date" {...register('hasta')} />
            </FormField>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Alumnos</legend>
            {alumnos.isLoading ? (
              <ListSkeleton rows={3} />
            ) : (
              <Controller
                control={control}
                name="alumnoIds"
                render={({ field }) => (
                  <ul className="max-h-60 divide-y overflow-y-auto rounded-md border">
                    {alumnos.data?.map((a) => {
                      const marcado = field.value.includes(a.id)
                      return (
                        <li key={a.id}>
                          <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 hover:bg-muted/50">
                            <Checkbox
                              checked={marcado}
                              onCheckedChange={(c) =>
                                field.onChange(
                                  c
                                    ? [...field.value, a.id]
                                    : field.value.filter((x) => x !== a.id),
                                )
                              }
                            />
                            <span className="text-sm font-medium">{a.nombre}</span>
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                )}
              />
            )}
            {errors.alumnoIds && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
                {errors.alumnoIds.message}
              </p>
            )}
          </fieldset>
          <Button type="submit" variant="accent" className="w-full" disabled={asignar.isPending}>
            {asignar.isPending ? 'Asignando…' : 'Asignar rutina'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
