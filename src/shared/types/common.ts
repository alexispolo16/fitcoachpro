export type ID = string
export type Rol = 'ENTRENADOR' | 'ALUMNO' | 'ADMIN'

export interface Usuario {
  id: ID
  nombre: string
  email: string
  rol: Rol
  /** Presente cuando rol = ALUMNO */
  alumnoId?: ID
}

export interface ApiError {
  message: string
  field?: string
}
