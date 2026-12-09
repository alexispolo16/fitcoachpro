import type { ID } from '@/shared/types/common'

export interface Sede {
  id: ID
  entrenadorId: ID
  nombre: string
  direccion: string
  ciudad: string
  /** Alumnos simultáneos que admite la sede */
  capacidad: number
  /** Horario de atención de la sede, p. ej. «Lun–Vie 06:00–21:00» */
  horarioAtencion?: string
}

export type SedeInput = Omit<Sede, 'id' | 'entrenadorId'>

export interface Horario {
  id: ID
  alumnoId: ID
  sedeId: ID
  /** 1 = lunes … 7 = domingo */
  dia: number
  /** HH:mm */
  hora: string
  duracionMin: number
}

export type HorarioInput = Omit<Horario, 'id'>

export type EstadoAsistencia = 'asistio' | 'falto' | 'justifico'
export const ESTADOS_ASISTENCIA: Record<EstadoAsistencia, string> = {
  asistio: 'Asistió',
  falto: 'Faltó',
  justifico: 'Justificó',
}

export interface Asistencia {
  id: ID
  horarioId: ID
  alumnoId: ID
  fecha: string
  estado: EstadoAsistencia
}

export interface AsistenciaInput {
  horarioId: ID
  alumnoId: ID
  fecha: string
  estado: EstadoAsistencia
}
