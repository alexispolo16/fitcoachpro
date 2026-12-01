import { z } from 'zod'
import { hoyISO } from '@/shared/utils/format'
import { numOpt, numReq } from '@/shared/utils/zod'

export const cardioSchema = z.object({
  fecha: z
    .string()
    .min(1, 'Elige la fecha.')
    .refine((v) => v <= hoyISO(), 'La fecha no puede ser futura.'),
  tipo: z.enum(['correr', 'caminata', 'bicicleta', 'eliptica', 'remo'], {
    errorMap: () => ({ message: 'Elige el tipo.' }),
  }),
  distanciaKm: numReq('La distancia', 0.01, 300),
  duracionMin: numReq('La duración', 1, 1440),
  fcPromedio: numOpt('Frecuencia cardiaca', 40, 230),
})
export type CardioFormValues = z.input<typeof cardioSchema>
