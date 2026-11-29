import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { FormField } from '@/shared/components/FormField'
import { Stat } from '@/shared/components/Stat'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Input, Select } from '@/shared/components/ui/input'
import { formatFecha, formatNum, hoyISO } from '@/shared/utils/format'
import { calcRitmo, formatRitmo } from '@/shared/utils/health'
import { useCardio, useCrearCardio, useEliminarCardio } from '../hooks'
import { cardioSchema, type CardioFormValues } from '../schemas'
import { TIPOS_CARDIO, type CardioInput } from '../types'

function CardioDialog({
  alumnoId,
  open,
  onOpenChange,
}: {
  alumnoId: string
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const crear = useCrearCardio(alumnoId)
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<CardioFormValues>({
    resolver: zodResolver(cardioSchema),
    defaultValues: { fecha: hoyISO(), tipo: 'correr' },
  })
  useEffect(() => {
    if (open) reset({ fecha: hoyISO(), tipo: 'correr' })
  }, [open, reset])
  const [dist, dur] = useWatch({ control, name: ['distanciaKm', 'duracionMin'] })
  const ritmo = calcRitmo(Number(dur), Number(dist))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar cardio</DialogTitle>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={handleSubmit((v) =>
            crear.mutate(v as unknown as CardioInput, {
              onSuccess: () => {
                toast.success('Sesión de cardio guardada')
                onOpenChange(false)
              },
              onError: (e) => toast.error(errorMessage(e)),
            }),
          )}
        >
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Fecha" error={errors.fecha?.message}>
              <Input type="date" max={hoyISO()} {...register('fecha')} />
            </FormField>
            <FormField label="Tipo" error={errors.tipo?.message}>
              <Select {...register('tipo')}>
                {Object.entries(TIPOS_CARDIO).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Distancia (km)" error={errors.distanciaKm?.message}>
              <Input type="number" step="0.01" inputMode="decimal" {...register('distanciaKm')} />
            </FormField>
            <FormField label="Duración (min)" error={errors.duracionMin?.message}>
              <Input type="number" step="0.5" inputMode="decimal" {...register('duracionMin')} />
            </FormField>
          </div>
          <div
            className="flex items-baseline justify-between rounded-lg bg-muted px-4 py-3"
            aria-live="polite"
          >
            <span className="text-sm font-semibold text-muted-foreground">Ritmo</span>
            <span className="num text-3xl">{formatRitmo(ritmo)}</span>
          </div>
          <FormField
            label="Frecuencia cardiaca promedio (lpm)"
            error={errors.fcPromedio?.message}
            hint="Opcional"
          >
            <Input type="number" inputMode="numeric" {...register('fcPromedio')} />
          </FormField>
          <Button type="submit" variant="accent" className="w-full" disabled={crear.isPending}>
            {crear.isPending ? 'Guardando…' : 'Guardar sesión'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function CardioPanel({
  alumnoId,
  editable = true,
}: {
  alumnoId: string
  editable?: boolean
}) {
  const query = useCardio(alumnoId)
  const eliminar = useEliminarCardio()
  const [abierto, setAbierto] = useState(false)
  const nueva = editable && (
    <Button variant="accent" onClick={() => setAbierto(true)}>
      <Plus className="size-4" /> Registrar cardio
    </Button>
  )

  return (
    <>
      <DataState
        query={query}
        empty={
          <EmptyState
            title="Sin sesiones de cardio"
            description="Registra tu primera salida para ver distancia y ritmo."
            action={nueva || undefined}
          />
        }
      >
        {(lista) => {
          const km = lista.reduce((s, c) => s + c.distanciaKm, 0)
          const min = lista.reduce((s, c) => s + c.duracionMin, 0)
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <Stat label="Sesiones" value={lista.length} />
                <Stat label="Distancia" value={formatNum(km)} unit="km" />
                <Stat
                  label="Ritmo medio"
                  value={formatRitmo(calcRitmo(min, km)).replace(' min/km', '')}
                  hint="min/km"
                  tone="accent"
                />
              </div>
              {nueva && <div className="flex justify-end">{nueva}</div>}
              <ul className="divide-y rounded-lg border bg-surface">
                {lista.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">
                        {TIPOS_CARDIO[c.tipo]} ·{' '}
                        <span className="num text-xl">{formatNum(c.distanciaKm, 2)} km</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatFecha(c.fecha)} · {c.duracionMin} min
                        {c.fcPromedio ? ` · ${c.fcPromedio} lpm` : ''}
                      </p>
                    </div>
                    <p className="num text-lg">
                      {formatRitmo(calcRitmo(c.duracionMin, c.distanciaKm))}
                    </p>
                    {editable && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Eliminar sesión del ${formatFecha(c.fecha)}`}
                        disabled={eliminar.isPending}
                        onClick={() =>
                          eliminar.mutate(c.id, {
                            onSuccess: () => toast.success('Sesión eliminada'),
                            onError: (e) => toast.error(errorMessage(e)),
                          })
                        }
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )
        }}
      </DataState>
      {editable && <CardioDialog alumnoId={alumnoId} open={abierto} onOpenChange={setAbierto} />}
    </>
  )
}
