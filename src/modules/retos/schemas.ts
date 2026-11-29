import { z } from 'zod'
import { hoyISO } from '@/shared/utils/format'

export const retoSchema = z.object({
  alumnoId: z.string().min(1, 'Elige un alumno.'),
  titulo: z
    .string()
    .trim()
    .min(4, 'Describe el reto (mínimo 4 caracteres).')
    .max(80, 'Máximo 80 caracteres.'),
  metrica: z.enum(['kg', 'km', 'reps', 'min'], {
    errorMap: () => ({ message: 'Elige la unidad.' }),
  }),
  valorMeta: z.coerce
    .number({ invalid_type_error: 'Escribe la meta.' })
    .positive('La meta debe ser mayor que 0.')
    .max(10000, 'Revisa este valor.'),
  fechaLimite: z
    .string()
    .min(1, 'Elige la fecha límite.')
    .refine((v) => v >= hoyISO(), 'La fecha límite no puede estar en el pasado.'),
})
export type RetoFormValues = z.input<typeof retoSchema>

export const progresoSchema = z.object({
  valorActual: z.coerce
    .number({ invalid_type_error: 'Escribe un número.' })
    .min(0, 'No puede ser negativo.')
    .max(10000, 'Revisa este valor.'),
})
