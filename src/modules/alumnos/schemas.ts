import { z } from 'zod'
import { hoyISO } from '@/shared/utils/format'
import { celularOpt, correo, nombre, numOpt, parrafoOpt } from '@/shared/utils/zod'

export const alumnoSchema = z.object({
  nombre: nombre('El nombre', 3, 80),
  email: correo,
  telefono: celularOpt,
  fechaNacimiento: z
    .string()
    .refine((v) => !v || v < hoyISO(), 'La fecha de nacimiento debe estar en el pasado.')
    .refine((v) => !v || v >= '1900-01-01', 'Revisa la fecha de nacimiento.')
    .optional(),
  sexo: z.enum(['hombre', 'mujer'], { errorMap: () => ({ message: 'Elige el sexo.' }) }),
  objetivo: z.enum(['bajar_peso', 'ganar_musculo', 'tonificar', 'rendimiento', 'salud'], {
    errorMap: () => ({ message: 'Elige un objetivo.' }),
  }),
  condicionInicial: parrafoOpt('La condición inicial', 400),
  pesoObjetivo: numOpt('Peso objetivo', 30, 500),
})

export type AlumnoFormValues = z.input<typeof alumnoSchema>
export type AlumnoFormOutput = z.output<typeof alumnoSchema>
