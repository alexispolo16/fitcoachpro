import { z } from 'zod'
import { entero, numReq, parrafoOpt, texto, textoOpt, urlOpt } from '@/shared/utils/zod'

export const ejercicioSchema = z.object({
  nombre: texto('El ejercicio', 3, 80),
  grupoMuscular: z.enum(
    ['pecho', 'espalda', 'piernas', 'gluteos', 'hombros', 'brazos', 'core', 'cardio'],
    {
      errorMap: () => ({ message: 'Elige un grupo muscular.' }),
    },
  ),
  equipo: z.enum(['barra', 'mancuernas', 'maquina', 'polea', 'peso_corporal', 'otro'], {
    errorMap: () => ({ message: 'Elige el equipo.' }),
  }),
  imagenUrl: urlOpt,
  videoUrl: urlOpt,
  descripcion: parrafoOpt('La descripción', 300),
})
export type EjercicioFormValues = z.infer<typeof ejercicioSchema>

export const ejercicioRutinaSchema = z.object({
  id: z.string(),
  ejercicioId: z.string().min(1, 'Elige un ejercicio.'),
  series: entero('Series', 1, 20),
  repeticiones: entero('Reps', 1, 200),
  cargaKg: numReq('Carga', 0, 1000),
  descansoSeg: entero('Descanso', 0, 600),
  notas: textoOpt('Las notas', 120),
})

export const rutinaSchema = z.object({
  nombre: texto('La rutina', 3, 80),
  descripcion: parrafoOpt('La descripción', 300),
  esPlantilla: z.boolean(),
  dias: z
    .array(
      z.object({
        id: z.string(),
        nombre: texto('El día', 1, 40),
        diaSemana: entero('El día', 1, 7),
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
