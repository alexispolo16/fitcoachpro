export type ID = string
export type Rol = 'ENTRENADOR' | 'ALUMNO' | 'ADMIN'

export interface Usuario {
  id: ID
  nombre: string
  email: string
  rol: Rol
  /** Presente cuando rol = ALUMNO */
  alumnoId?: ID
  /** Solo ENTRENADOR: estado de su suscripción (ausente = activo). */
  estado?: 'pendiente_pago' | 'por_verificar' | 'activo' | 'suspendido'
  planId?: ID
}

export interface ApiError {
  message: string
  field?: string
}
