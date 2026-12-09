import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { FormField } from '@/shared/components/FormField'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Input, Select, Textarea } from '@/shared/components/ui/input'
import { useGuardarEjercicio } from '../hooks'
import { ejercicioSchema, type EjercicioFormValues } from '../schemas'
import { EQUIPOS, GRUPOS, type Ejercicio } from '../types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  ejercicio?: Ejercicio | null
}

const vacio = { nombre: '', descripcion: '', imagenUrl: '', videoUrl: '' }

export function EjercicioDialog({ open, onOpenChange, ejercicio }: Props) {
  const guardar = useGuardarEjercicio()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EjercicioFormValues>({ resolver: zodResolver(ejercicioSchema), defaultValues: vacio })

  useEffect(() => {
    if (!open) return
    reset(
      ejercicio
        ? {
            nombre: ejercicio.nombre,
            grupoMuscular: ejercicio.grupoMuscular,
            equipo: ejercicio.equipo,
            descripcion: ejercicio.descripcion ?? '',
            imagenUrl: ejercicio.imagenUrl ?? '',
            videoUrl: ejercicio.videoUrl ?? '',
          }
        : vacio,
    )
  }, [open, ejercicio, reset])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{ejercicio ? 'Editar ejercicio' : 'Nuevo ejercicio'}</DialogTitle>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={handleSubmit((data) =>
            guardar.mutate(
              { id: ejercicio?.id, data },
              {
                onSuccess: () => {
                  toast.success(ejercicio ? 'Cambios guardados' : 'Ejercicio creado')
                  onOpenChange(false)
                },
                onError: (e) => toast.error(errorMessage(e)),
              },
            ),
          )}
        >
          <FormField label="Nombre" error={errors.nombre?.message}>
            <Input mask="texto" maxLength={80} autoComplete="off" {...register('nombre')} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Grupo muscular" error={errors.grupoMuscular?.message}>
              <Select defaultValue="" {...register('grupoMuscular')}>
                <option value="" disabled>
                  Elige uno
                </option>
                {Object.entries(GRUPOS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Equipo" error={errors.equipo?.message}>
              <Select defaultValue="" {...register('equipo')}>
                <option value="" disabled>
                  Elige uno
                </option>
                {Object.entries(EQUIPOS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          <FormField
            label="Descripción"
            error={errors.descripcion?.message}
            hint="Opcional. Cómo se ejecuta, puntos clave."
          >
            <Textarea maxLength={300} {...register('descripcion')} />
          </FormField>
          <FormField label="Imagen (URL)" error={errors.imagenUrl?.message} hint="Opcional">
            <Input type="url" inputMode="url" {...register('imagenUrl')} />
          </FormField>
          <FormField
            label="Video (URL)"
            error={errors.videoUrl?.message}
            hint="Opcional. YouTube, Vimeo o enlace directo."
          >
            <Input type="url" inputMode="url" {...register('videoUrl')} />
          </FormField>
          <Button type="submit" variant="accent" className="w-full" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : ejercicio ? 'Guardar cambios' : 'Crear ejercicio'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
