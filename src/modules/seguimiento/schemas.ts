import { z } from 'zod'
import { hoyISO } from '@/shared/utils/format'
import { numOpt, numReq } from '@/shared/utils/zod'

export const medicionSchema = z.object({
  fecha: z
    .string()
    .min(1, 'Elige la fecha.')
    .refine((v) => v <= hoyISO(), 'La fecha no puede ser futura.'),
  pesoKg: numReq('El peso', 20, 500),
  estaturaCm: numReq('La estatura', 100, 230),
  grasaPct: numOpt('Grasa', 3, 70),
  cinturaCm: numOpt('Cintura', 30, 330),
  caderaCm: numOpt('Cadera', 40, 320),
  pechoCm: numOpt('Pecho', 50, 300),
  cuelloCm: numOpt('Cuello', 20, 90),
  hombrosCm: numOpt('Hombros', 60, 300),
  abdomenCm: numOpt('Abdomen', 30, 330),
  brazoDerCm: numOpt('Brazo derecho', 10, 110),
  brazoIzqCm: numOpt('Brazo izquierdo', 10, 110),
  antebrazoDerCm: numOpt('Antebrazo derecho', 10, 80),
  antebrazoIzqCm: numOpt('Antebrazo izquierdo', 10, 80),
  musloDerCm: numOpt('Muslo derecho', 20, 170),
  musloIzqCm: numOpt('Muslo izquierdo', 20, 170),
  piernaDerCm: numOpt('Pierna derecha', 15, 110),
  piernaIzqCm: numOpt('Pierna izquierda', 15, 110),
})

export type MedicionFormValues = z.input<typeof medicionSchema>
export type MedicionFormOutput = z.output<typeof medicionSchema>
