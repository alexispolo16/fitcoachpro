import { z } from 'zod'
import { entero, nombre, texto, textoOpt } from '@/shared/utils/zod'

export const sedeSchema = z.object({
  nombre: texto('El nombre de la sede', 3, 60),
  direccion: texto('La dirección', 5, 120),
  ciudad: nombre('La ciudad', 2, 40),
  capacidad: entero('La capacidad', 1, 200),
  horarioAtencion: textoOpt('El horario de atención', 60),
})
export type SedeFormValues = z.input<typeof sedeSchema>

export const horarioSchema = z.object({
  alumnoId: z.string().min(1, 'Elige un alumno.'),
  sedeId: z.string().min(1, 'Elige una sede.'),
  dia: z.coerce.number().int().min(1, 'Elige un día.').max(7),
  hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Elige una hora válida.'),
  duracionMin: entero('La duración', 15, 240),
})
export type HorarioFormValues = z.input<typeof horarioSchema>
