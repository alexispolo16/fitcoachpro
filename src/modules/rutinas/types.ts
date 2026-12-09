import type { ID } from '@/shared/types/common'

export type GrupoMuscular =
  'pecho' | 'espalda' | 'piernas' | 'gluteos' | 'hombros' | 'brazos' | 'core' | 'cardio'

export const GRUPOS: Record<GrupoMuscular, string> = {
  pecho: 'Pecho',
  espalda: 'Espalda',
  piernas: 'Piernas',
  gluteos: 'Glúteos',
  hombros: 'Hombros',
  brazos: 'Brazos',
  core: 'Core',
  cardio: 'Cardio',
}

export type Equipo = 'barra' | 'mancuernas' | 'maquina' | 'polea' | 'peso_corporal' | 'otro'

export const EQUIPOS: Record<Equipo, string> = {
  barra: 'Barra',
  mancuernas: 'Mancuernas',
  maquina: 'Máquina',
  polea: 'Polea',
  peso_corporal: 'Peso corporal',
  otro: 'Otro',
}

export interface Ejercicio {
  id: ID
  entrenadorId: ID
  nombre: string
  grupoMuscular: GrupoMuscular
  equipo: Equipo
  imagenUrl?: string
  videoUrl?: string
  descripcion?: string
}

export type EjercicioInput = Omit<Ejercicio, 'id' | 'entrenadorId'>

export interface EjercicioRutina {
  id: ID
  ejercicioId: ID
  series: number
  repeticiones: number
  cargaKg: number
  descansoSeg: number
  notas?: string
}

export interface DiaRutina {
  id: ID
  nombre: string
  /** 1 = lunes … 7 = domingo */
  diaSemana: number
  ejercicios: EjercicioRutina[]
}

export interface Rutina {
  id: ID
  entrenadorId: ID
  nombre: string
  descripcion?: string
  esPlantilla: boolean
  dias: DiaRutina[]
}

export type RutinaInput = Omit<Rutina, 'id' | 'entrenadorId'>

export interface AsignacionRutina {
  id: ID
  rutinaId: ID
  alumnoId: ID
  desde: string
  hasta: string
}

export interface AsignarInput {
  alumnoIds: ID[]
  desde: string
  hasta: string
}

export interface ItemSesion {
  ejercicioRutinaId: ID
  hecho: boolean
  cargaReal?: number
}

export interface SesionRutina {
  id: ID
  alumnoId: ID
  fecha: string
  diaRutinaId: ID
  items: ItemSesion[]
}

export interface RutinaHoy {
  asignacion: AsignacionRutina | null
  rutina: Rutina | null
  dia: DiaRutina | null
  sesion: SesionRutina | null
}
