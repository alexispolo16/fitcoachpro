import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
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
import { Input } from '@/shared/components/ui/input'
import { hoyISO } from '@/shared/utils/format'
import { calcIMC, categoriaIMC } from '@/shared/utils/health'
import { useCrearMedicion } from '../hooks'
import { medicionSchema, type MedicionFormValues } from '../schemas'
import {
  CAMPOS_TRONCO,
  CAMPOS_TRONCO_EXTRA,
  EXTREMIDADES,
  type Medicion,
  type MedicionInput,
} from '../types'

interface Props {
  alumnoId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Última medición: precarga la estatura. */
  ultima?: Medicion
}

export function MedicionDialog({ alumnoId, open, onOpenChange, ultima }: Props) {
  const crear = useCrearMedicion(alumnoId)
  const {
    register,
    handleSubmit,
    control,
    setError,
    reset,
    formState: { errors },
  } = useForm<MedicionFormValues>({
    resolver: zodResolver(medicionSchema),
    defaultValues: { fecha: hoyISO(), estaturaCm: ultima?.estaturaCm },
  })

  useEffect(() => {
    if (open) reset({ fecha: hoyISO(), estaturaCm: ultima?.estaturaCm })
  }, [open, ultima?.estaturaCm, reset])

  const [peso, estatura] = useWatch({ control, name: ['pesoKg', 'estaturaCm'] })
  const imc = calcIMC(Number(peso), Number(estatura))
  const categoria = categoriaIMC(imc)

  const onSubmit = (v: MedicionFormValues) =>
    crear.mutate(v as unknown as MedicionInput, {
      onSuccess: () => {
        toast.success('Medición guardada')
        reset()
        onOpenChange(false)
      },
      onError: (e) => {
        if (isAxiosError(e) && e.response?.status === 409)
          setError('fecha', { message: errorMessage(e) })
        else toast.error(errorMessage(e))
      },
    })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar medición</DialogTitle>
          <DialogDescription>El IMC se calcula solo con el peso y la estatura.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField label="Fecha" error={errors.fecha?.message}>
            <Input type="date" max={hoyISO()} {...register('fecha')} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Peso (kg)" error={errors.pesoKg?.message}>
              <Input type="number" step="0.1" inputMode="decimal" {...register('pesoKg')} />
            </FormField>
            <FormField label="Estatura (cm)" error={errors.estaturaCm?.message}>
              <Input type="number" step="1" inputMode="numeric" {...register('estaturaCm')} />
            </FormField>
          </div>
          <div
            className="flex items-baseline justify-between rounded-lg bg-muted px-4 py-3"
            aria-live="polite"
          >
            <span className="text-sm font-semibold text-muted-foreground">IMC</span>
            <span className="num text-3xl">
              {imc ?? '—'}
              {categoria && (
                <span className="ml-2 font-sans text-sm font-semibold">{categoria}</span>
              )}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {CAMPOS_TRONCO.map((c) => (
              <FormField
                key={c.key}
                label={`${c.label} (${c.unit})`}
                error={errors[c.key]?.message}
                hint="Opcional"
              >
                <Input type="number" step="0.1" inputMode="decimal" {...register(c.key)} />
              </FormField>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {CAMPOS_TRONCO_EXTRA.map((c) => (
              <FormField
                key={c.key}
                label={`${c.label} (${c.unit})`}
                error={errors[c.key]?.message}
                hint="Opcional"
              >
                <Input type="number" step="0.1" inputMode="decimal" {...register(c.key)} />
              </FormField>
            ))}
          </div>
          <fieldset className="space-y-3 rounded-lg border p-3">
            <legend className="px-1 text-sm font-semibold">Extremidades (cm)</legend>
            {EXTREMIDADES.map((e) => (
              <div key={e.label} className="grid grid-cols-[5.5rem_1fr_1fr] items-start gap-2">
                <span className="pt-2.5 text-sm font-medium">{e.label}</span>
                <FormField label="Derecho" error={errors[e.der]?.message}>
                  <Input type="number" step="0.1" inputMode="decimal" {...register(e.der)} />
                </FormField>
                <FormField label="Izquierdo" error={errors[e.izq]?.message}>
                  <Input type="number" step="0.1" inputMode="decimal" {...register(e.izq)} />
                </FormField>
              </div>
            ))}
          </fieldset>
          <Button type="submit" variant="accent" className="w-full" disabled={crear.isPending}>
            {crear.isPending ? 'Guardando…' : 'Guardar medición'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
