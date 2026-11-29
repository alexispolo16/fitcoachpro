import type { ID } from '@/shared/types/common'

export type MetricaReto = 'kg' | 'km' | 'reps' | 'min'
export const METRICAS: Record<MetricaReto, string> = {
  kg: 'kg',
  km: 'km',
  reps: 'repeticiones',
  min: 'minutos',
}

export interface Reto {
  id: ID
  alumnoId: ID
  titulo: string
  metrica: MetricaReto
  valorMeta: number
  valorActual: number
  fechaLimite: string
}

export type RetoInput = Omit<Reto, 'id' | 'valorActual'>

export interface Insignia {
  id: ID
  alumnoId: ID
  retoId: ID
  titulo: string
  obtenidaEn: string
}

export type EstadoReto = 'cumplido' | 'en_curso' | 'vencido'
