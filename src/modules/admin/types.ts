import type { ID } from '@/shared/types/common'

export interface Plan {
  id: ID
  nombre: 'Básico' | 'Pro' | 'Premium' | string
  precioMensual: number
  limiteAlumnos: number
  descripcion: string
}

export interface Entrenador {
  id: ID
  nombre: string
  email: string
  planId: ID
  alumnosActivos: number
  creadoEn: string
}

export interface UsoPlan {
  plan: Plan
  alumnosActivos: number
  limite: number
  excedido: boolean
}
