import { z } from 'zod'
import { hoyISO } from '@/shared/utils/format'
import { numOpt } from '@/shared/utils/zod'

export const cardioSchema = z.object({
  fecha: z
    .string()
    .min(1, 'Elige la fecha.')
    .refine((v) => v <= hoyISO(), 'La fecha no puede ser futura.'),
  tipo: z.enum(['correr', 'caminata', 'bicicleta', 'eliptica', 'remo'], {
    errorMap: () => ({ message: 'Elige el tipo.' }),
  }),
  distanciaKm: z.coerce
    .number({ invalid_type_error: 'Escribe la distancia.' })
    .positive('La distancia debe ser mayor que 0.')
    .max(300, 'Máximo 300 km.'),
  duracionMin: z.coerce
    .number({ invalid_type_error: 'Escribe la duración.' })
    .positive('La duración debe ser mayor que 0.')
    .max(1440, 'Máximo 1440 min.'),
  fcPromedio: numOpt('Frecuencia cardiaca', 40, 230),
})
export type CardioFormValues = z.input<typeof cardioSchema>
