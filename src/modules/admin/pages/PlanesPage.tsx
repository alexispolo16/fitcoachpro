import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { errorMessage } from '@/shared/api/client'
import { DataState } from '@/shared/components/DataState'
import { FormField } from '@/shared/components/FormField'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Input, Textarea } from '@/shared/components/ui/input'
import { formatUSD } from '@/shared/utils/format'
import { useGuardarPlan, usePlanes } from '../hooks'
import type { Plan } from '../types'

const schema = z.object({
  nombre: z.string().trim().min(3, 'Escribe el nombre del plan.').max(30, 'Máximo 30 caracteres.'),
  precioMensual: z.coerce
    .number({ invalid_type_error: 'Escribe el precio.' })
    .min(0, 'El precio no puede ser negativo.')
    .max(1000, 'Revisa el precio.'),
  limiteAlumnos: z.coerce
    .number({ invalid_type_error: 'Escribe el límite.' })
    .int('Usa un número entero.')
    .min(1, 'Mínimo 1 alumno.')
    .max(10000, 'Revisa el límite.'),
  descripcion: z
    .string()
    .trim()
    .min(5, 'Describe brevemente el plan.')
    .max(120, 'Máximo 120 caracteres.'),
})
type Values = z.input<typeof schema>

function PlanDialog({
  plan,
  open,
  onOpenChange,
}: {
  plan: Plan | null
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const guardar = useGuardarPlan()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) })
  useEffect(() => {
    if (open) reset(plan ?? { nombre: '', descripcion: '', precioMensual: 0, limiteAlumnos: 10 })
  }, [open, plan, reset])
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{plan ? `Editar plan ${plan.nombre}` : 'Nuevo plan'}</DialogTitle>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={handleSubmit((v) =>
            guardar.mutate(
              { id: plan?.id, data: v as unknown as Omit<Plan, 'id'> },
              {
                onSuccess: () => {
                  toast.success('Plan guardado')
                  onOpenChange(false)
                },
                onError: (e) => toast.error(errorMessage(e)),
              },
            ),
          )}
        >
          <FormField label="Nombre" error={errors.nombre?.message}>
            <Input {...register('nombre')} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Precio mensual (USD)" error={errors.precioMensual?.message}>
              <Input type="number" step="0.01" inputMode="decimal" {...register('precioMensual')} />
            </FormField>
            <FormField label="Límite de alumnos" error={errors.limiteAlumnos?.message}>
              <Input type="number" inputMode="numeric" {...register('limiteAlumnos')} />
            </FormField>
          </div>
          <FormField label="Descripción" error={errors.descripcion?.message}>
            <Textarea {...register('descripcion')} />
          </FormField>
          <Button type="submit" variant="accent" className="w-full" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : 'Guardar plan'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function PlanesPage() {
  const query = usePlanes()
  const [abierto, setAbierto] = useState(false)
  const [editando, setEditando] = useState<Plan | null>(null)
  const abrir = (p: Plan | null) => {
    setEditando(p)
    setAbierto(true)
  }
  return (
    <>
      <PageHeader
        title="Planes de suscripción"
        description="Precio y límite de alumnos activos por plan."
        actions={
          <Button variant="accent" onClick={() => abrir(null)}>
            <Plus className="size-4" /> Nuevo plan
          </Button>
        }
      />
      <DataState
        query={query}
        empty={<p className="text-center text-muted-foreground">No hay planes.</p>}
      >
        {(planes) => (
          <ul className="grid gap-4 md:grid-cols-3">
            {planes.map((p) => (
              <li key={p.id} className="flex flex-col rounded-lg border bg-surface p-5">
                <h2 className="font-display text-2xl font-semibold uppercase">{p.nombre}</h2>
                <p className="num mt-2 text-6xl leading-none">
                  {formatUSD(p.precioMensual).replace(',00', '')}
                  <span className="font-sans text-sm font-medium text-muted-foreground"> /mes</span>
                </p>
                <p className="mt-4 text-sm">
                  <span className="num text-3xl">{p.limiteAlumnos}</span> alumnos activos
                </p>
                <p className="mt-1 flex-1 text-sm text-muted-foreground">{p.descripcion}</p>
                <Button variant="outline" className="mt-4" onClick={() => abrir(p)}>
                  <Pencil className="size-4" /> Editar
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DataState>
      <PlanDialog plan={editando} open={abierto} onOpenChange={setAbierto} />
    </>
  )
}
