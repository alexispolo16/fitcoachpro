import { z } from 'zod'

export const ejercicioSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(3, 'Escribe el nombre del ejercicio.')
    .max(80, 'Máximo 80 caracteres.'),
  grupoMuscular: z.enum(
    ['pecho', 'espalda', 'piernas', 'gluteos', 'hombros', 'brazos', 'core', 'cardio'],
    {
      errorMap: () => ({ message: 'Elige un grupo muscular.' }),
    },
  ),
  equipo: z.enum(['barra', 'mancuernas', 'maquina', 'polea', 'peso_corporal', 'otro'], {
    errorMap: () => ({ message: 'Elige el equipo.' }),
  }),
  imagenUrl: z
    .string()
    .url('Escribe una URL válida que empiece con https://')
    .or(z.literal(''))
    .optional(),
  videoUrl: z
    .string()
    .url('Escribe una URL válida que empiece con https://')
    .or(z.literal(''))
    .optional(),
})
export type EjercicioFormValues = z.infer<typeof ejercicioSchema>

const entero = (label: string, min: number, max: number) =>
  z.coerce
    .number({ invalid_type_error: `${label}: escribe un número.` })
    .int(`${label}: usa un número entero.`)
    .min(min, `${label}: mínimo ${min}.`)
    .max(max, `${label}: máximo ${max}.`)

export const ejercicioRutinaSchema = z.object({
  id: z.string(),
  ejercicioId: z.string().min(1, 'Elige un ejercicio.'),
  series: entero('Series', 1, 20),
  repeticiones: entero('Reps', 1, 200),
  cargaKg: z.coerce
    .number({ invalid_type_error: 'Carga: escribe un número.' })
    .min(0, 'Carga: mínimo 0.')
    .max(1000, 'Carga: máximo 1000.'),
  descansoSeg: entero('Descanso', 0, 600),
})

export const rutinaSchema = z.object({
  nombre: z.string().trim().min(3, 'Ponle un nombre a la rutina.').max(80, 'Máximo 80 caracteres.'),
  descripcion: z.string().max(300, 'Máximo 300 caracteres.').optional(),
  esPlantilla: z.boolean(),
  dias: z
    .array(
      z.object({
        id: z.string(),
        nombre: z.string().trim().min(1, 'Nombra el día.'),
        diaSemana: z.coerce.number().int().min(1).max(7),
        ejercicios: z.array(ejercicioRutinaSchema).min(1, 'Añade al menos un ejercicio al día.'),
      }),
    )
    .min(1, 'Añade al menos un día.'),
})
export type RutinaFormValues = z.input<typeof rutinaSchema>

export const asignarSchema = z
  .object({
    alumnoIds: z.array(z.string()).min(1, 'Elige al menos un alumno.'),
    desde: z.string().min(1, 'Elige la fecha de inicio.'),
    hasta: z.string().min(1, 'Elige la fecha de fin.'),
  })
  .refine((d) => d.hasta >= d.desde, {
    path: ['hasta'],
    message: 'La fecha de fin debe ser posterior al inicio.',
  })
export type AsignarFormValues = z.infer<typeof asignarSchema>
