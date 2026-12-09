import { zodResolver } from '@hookform/resolvers/zod'
import { Clock, MapPin, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { FormField } from '@/shared/components/FormField'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { useEliminarSede, useGuardarSede, useSedes } from '../hooks'
import { sedeSchema, type SedeFormValues } from '../schemas'
import type { Sede, SedeInput } from '../types'

function SedeDialog({
  open,
  onOpenChange,
  sede,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  sede: Sede | null
}) {
  const guardar = useGuardarSede()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SedeFormValues>({
    resolver: zodResolver(sedeSchema),
    defaultValues: { nombre: '', direccion: '', ciudad: '', capacidad: 4, horarioAtencion: '' },
  })
  useEffect(() => {
    if (open)
      reset(
        sede
          ? {
              nombre: sede.nombre,
              direccion: sede.direccion,
              ciudad: sede.ciudad,
              capacidad: sede.capacidad,
              horarioAtencion: sede.horarioAtencion ?? '',
            }
          : { nombre: '', direccion: '', ciudad: '', capacidad: 4, horarioAtencion: '' },
      )
  }, [open, sede, reset])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{sede ? 'Editar sede' : 'Nueva sede'}</DialogTitle>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={handleSubmit((v) =>
            guardar.mutate(
              { id: sede?.id, data: v as unknown as SedeInput },
              {
                onSuccess: () => {
                  toast.success(sede ? 'Cambios guardados' : 'Sede creada')
                  onOpenChange(false)
                },
                onError: (e) => toast.error(errorMessage(e)),
              },
            ),
          )}
        >
          <FormField label="Nombre" error={errors.nombre?.message}>
            <Input mask="texto" maxLength={60} {...register('nombre')} />
          </FormField>
          <FormField label="Dirección" error={errors.direccion?.message}>
            <Input mask="texto" maxLength={120} {...register('direccion')} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Ciudad" error={errors.ciudad?.message}>
              <Input mask="nombre" maxLength={40} {...register('ciudad')} />
            </FormField>
            <FormField label="Capacidad" error={errors.capacidad?.message} hint="Alumnos a la vez">
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={200}
                step={1}
                {...register('capacidad')}
              />
            </FormField>
          </div>
          <FormField
            label="Horario de atención"
            error={errors.horarioAtencion?.message}
            hint="Opcional. Ej. Lun–Vie 06:00–21:00"
          >
            <Input mask="texto" maxLength={60} {...register('horarioAtencion')} />
          </FormField>
          <Button type="submit" variant="accent" className="w-full" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : sede ? 'Guardar cambios' : 'Crear sede'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function SedesPage() {
  const query = useSedes()
  const eliminar = useEliminarSede()
  const [abierto, setAbierto] = useState(false)
  const [editando, setEditando] = useState<Sede | null>(null)
  const [aBorrar, setABorrar] = useState<Sede | null>(null)
  const abrir = (s: Sede | null) => {
    setEditando(s)
    setAbierto(true)
  }

  return (
    <>
      <PageHeader
        title="Sedes"
        description="Los gimnasios o espacios donde entrenas."
        actions={
          <Button variant="accent" onClick={() => abrir(null)}>
            <Plus className="size-4" /> Nueva sede
          </Button>
        }
      />
      <DataState
        query={query}
        empty={
          <EmptyState
            title="Aún no tienes sedes"
            description="Crea una sede para poder agendar horarios."
            action={
              <Button variant="accent" onClick={() => abrir(null)}>
                Crear sede
              </Button>
            }
          />
        }
      >
        {(sedes) => (
          <ul className="grid gap-3 md:grid-cols-2">
            {sedes.map((s) => (
              <li key={s.id} className="rounded-lg border bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl font-semibold leading-tight">
                      {s.nombre}
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="size-4 shrink-0" aria-hidden />
                      {s.direccion}, {s.ciudad}
                    </p>
                  </div>
                  <div className="flex shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Editar ${s.nombre}`}
                      onClick={() => abrir(s)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Eliminar ${s.nombre}`}
                      onClick={() => setABorrar(s)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
                {s.horarioAtencion && (
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Clock className="size-4 shrink-0" aria-hidden />
                    {s.horarioAtencion}
                  </p>
                )}
                <p className="mt-3 flex items-center gap-1.5 text-sm">
                  <Users className="size-4" aria-hidden />
                  <span className="num text-xl">{s.capacidad}</span> alumnos a la vez
                </p>
              </li>
            ))}
          </ul>
        )}
      </DataState>
      <SedeDialog open={abierto} onOpenChange={setAbierto} sede={editando} />
      <ConfirmDialog
        open={!!aBorrar}
        onOpenChange={(o) => !o && setABorrar(null)}
        title={`¿Eliminar ${aBorrar?.nombre}?`}
        description="No podrás eliminarla si tiene horarios asignados."
        confirmLabel="Eliminar"
        destructive
        loading={eliminar.isPending}
        onConfirm={() =>
          aBorrar &&
          eliminar.mutate(aBorrar.id, {
            onSuccess: () => {
              toast.success('Sede eliminada')
              setABorrar(null)
            },
            onError: (e) => {
              toast.error(errorMessage(e))
              setABorrar(null)
            },
          })
        }
      />
    </>
  )
}
