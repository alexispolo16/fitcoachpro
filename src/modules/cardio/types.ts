import type { ID } from '@/shared/types/common'

export type TipoCardio = 'correr' | 'caminata' | 'bicicleta' | 'eliptica' | 'remo'
export const TIPOS_CARDIO: Record<TipoCardio, string> = {
  correr: 'Correr',
  caminata: 'Caminata',
  bicicleta: 'Bicicleta',
  eliptica: 'Elíptica',
  remo: 'Remo',
}

export interface SesionCardio {
  id: ID
  alumnoId: ID
  fecha: string
  tipo: TipoCardio
  distanciaKm: number
  duracionMin: number
  fcPromedio?: number
}

export type CardioInput = Omit<SesionCardio, 'id' | 'alumnoId'>
