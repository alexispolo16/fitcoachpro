import { z } from 'zod'

export const sedeSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(3, 'Escribe el nombre de la sede.')
    .max(60, 'Máximo 60 caracteres.'),
  direccion: z.string().trim().min(5, 'Escribe la dirección.').max(120, 'Máximo 120 caracteres.'),
  ciudad: z.string().trim().min(2, 'Escribe la ciudad.').max(40, 'Máximo 40 caracteres.'),
  capacidad: z.coerce
    .number({ invalid_type_error: 'Escribe un número.' })
    .int('Usa un número entero.')
    .min(1, 'Mínimo 1 alumno.')
    .max(200, 'Máximo 200 alumnos.'),
})
export type SedeFormValues = z.input<typeof sedeSchema>

export const horarioSchema = z.object({
  alumnoId: z.string().min(1, 'Elige un alumno.'),
  sedeId: z.string().min(1, 'Elige una sede.'),
  dia: z.coerce.number().int().min(1, 'Elige un día.').max(7),
  hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Elige una hora válida.'),
  duracionMin: z.coerce
    .number({ invalid_type_error: 'Escribe la duración.' })
    .int()
    .min(15, 'Mínimo 15 min.')
    .max(240, 'Máximo 240 min.'),
})
export type HorarioFormValues = z.input<typeof horarioSchema>
