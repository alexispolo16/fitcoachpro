import type { ID } from '@/shared/types/common'

export interface Plan {
  id: ID
  nombre: 'Básico' | 'Pro' | 'Premium' | string
  precioMensual: number
  limiteAlumnos: number
  descripcion: string
}

/** Ciclo de la suscripción: pago pendiente → comprobante enviado → activo (o suspendido). */
export type EstadoEntrenador = 'pendiente_pago' | 'por_verificar' | 'activo' | 'suspendido'

export const ESTADO_LABEL: Record<EstadoEntrenador, string> = {
  pendiente_pago: 'Pendiente de pago',
  por_verificar: 'Pago por verificar',
  activo: 'Activo',
  suspendido: 'Suspendido',
}

export interface DatosBancarios {
  banco: string
  tipoCuenta: string
  numeroCuenta: string
  titular: string
  identificacion: string
  email: string
}

export interface Entrenador {
  id: ID
  nombre: string
  email: string
  planId: ID
  estado: EstadoEntrenador
  telefono?: string
  especialidad?: string
  /** El administrador rechazó el último comprobante; el entrenador debe enviar otro. */
  pagoRechazado?: boolean
  /** Referencia o nº de comprobante que informó el entrenador. */
  referenciaPago?: string
  pagoReportadoEn?: string
  alumnosActivos: number
  creadoEn: string
}

export interface UsoPlan {
  plan: Plan
  alumnosActivos: number
  limite: number
  excedido: boolean
}
