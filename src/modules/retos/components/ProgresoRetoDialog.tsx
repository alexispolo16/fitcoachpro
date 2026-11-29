import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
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
import { useProgresoReto } from '../hooks'
import { progresoSchema } from '../schemas'
import type { Reto } from '../types'

export function ProgresoRetoDialog({ reto, onClose }: { reto: Reto | null; onClose: () => void }) {
  const progreso = useProgresoReto()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<{ valorActual: number }>({ resolver: zodResolver(progresoSchema) })
  useEffect(() => {
    if (reto) reset({ valorActual: reto.valorActual })
  }, [reto, reset])

  return (
    <Dialog open={!!reto} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Actualizar progreso</DialogTitle>
          <DialogDescription>
            {reto?.titulo} · meta {reto?.valorMeta} {reto?.metrica}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={handleSubmit(
            (v) =>
              reto &&
              progreso.mutate(
                { id: reto.id, valor: v.valorActual },
                {
                  onSuccess: (r) => {
                    toast.success(
                      r.valorActual >= r.valorMeta
                        ? '¡Reto cumplido! Se otorgó la insignia.'
                        : 'Progreso actualizado',
                    )
                    onClose()
                  },
                  onError: (e) => toast.error(errorMessage(e)),
                },
              ),
          )}
        >
          <FormField label={`Valor actual (${reto?.metrica})`} error={errors.valorActual?.message}>
            <Input type="number" step="0.1" inputMode="decimal" {...register('valorActual')} />
          </FormField>
          <Button type="submit" variant="accent" className="w-full" disabled={progreso.isPending}>
            {progreso.isPending ? 'Guardando…' : 'Guardar progreso'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
