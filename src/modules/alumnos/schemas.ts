import { z } from 'zod'
import { numOpt } from '@/shared/utils/zod'

export const alumnoSchema = z.object({
  nombre: z.string().trim().min(3, 'Escribe el nombre completo.').max(80, 'Máximo 80 caracteres.'),
  email: z
    .string()
    .min(1, 'Escribe el correo.')
    .email('Escribe un correo válido, por ejemplo nombre@correo.com.'),
  telefono: z
    .string()
    .trim()
    .regex(/^(\+?593|0)?9\d{8}$/, 'Usa un celular de Ecuador, por ejemplo 0991234567.')
    .or(z.literal(''))
    .optional(),
  fechaNacimiento: z
    .string()
    .refine(
      (v) => !v || new Date(v) < new Date(),
      'La fecha de nacimiento debe estar en el pasado.',
    )
    .optional(),
  sexo: z.enum(['hombre', 'mujer'], { errorMap: () => ({ message: 'Elige el sexo.' }) }),
  objetivo: z.enum(['bajar_peso', 'ganar_musculo', 'tonificar', 'rendimiento', 'salud'], {
    errorMap: () => ({ message: 'Elige un objetivo.' }),
  }),
  condicionInicial: z.string().max(400, 'Máximo 400 caracteres.').optional(),
  pesoObjetivo: numOpt('Peso objetivo', 30, 500),
})

export type AlumnoFormValues = z.input<typeof alumnoSchema>
export type AlumnoFormOutput = z.output<typeof alumnoSchema>
