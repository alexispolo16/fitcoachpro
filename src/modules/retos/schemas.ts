import { z } from 'zod'
import { hoyISO } from '@/shared/utils/format'
import { numReq, texto } from '@/shared/utils/zod'

export const retoSchema = z.object({
  alumnoId: z.string().min(1, 'Elige un alumno.'),
  titulo: texto('El reto', 4, 80),
  metrica: z.enum(['kg', 'km', 'reps', 'min'], {
    errorMap: () => ({ message: 'Elige la unidad.' }),
  }),
  valorMeta: numReq('La meta', 0.01, 10000),
  fechaLimite: z
    .string()
    .min(1, 'Elige la fecha límite.')
    .refine((v) => v >= hoyISO(), 'La fecha límite no puede estar en el pasado.'),
})
export type RetoFormValues = z.input<typeof retoSchema>

export const progresoSchema = z.object({
  valorActual: numReq('El valor', 0, 10000),
})
