import type { ID } from '@/shared/types/common'

export type Objetivo = 'bajar_peso' | 'ganar_musculo' | 'tonificar' | 'rendimiento' | 'salud'

export const OBJETIVOS: Record<Objetivo, string> = {
  bajar_peso: 'Bajar de peso',
  ganar_musculo: 'Ganar músculo',
  tonificar: 'Tonificar',
  rendimiento: 'Rendimiento deportivo',
  salud: 'Salud general',
}

export type Sexo = 'hombre' | 'mujer'

export const SEXOS: Record<Sexo, string> = { hombre: 'Hombre', mujer: 'Mujer' }

export interface Alumno {
  id: ID
  entrenadorId: ID
  nombre: string
  email: string
  telefono?: string
  fechaNacimiento?: string
  sexo?: Sexo
  objetivo: Objetivo
  condicionInicial?: string
  pesoObjetivo?: number
  activo: boolean
  invitado: boolean
  /** Fecha en que el alumno aceptó el tratamiento de sus datos de salud (LOPDP) */
  consentimientoDatosEn?: string
  creadoEn: string
}

export type AlumnoInput = Omit<
  Alumno,
  'id' | 'entrenadorId' | 'activo' | 'invitado' | 'creadoEn' | 'sexo'
> & { sexo: Sexo }

export interface FiltrosAlumnos {
  q?: string
  estado?: 'activo' | 'inactivo' | ''
  objetivo?: Objetivo | ''
}
