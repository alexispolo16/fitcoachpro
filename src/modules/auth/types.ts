import type { Usuario } from '@/shared/types/common'

export interface SesionAuth {
  token: string
  user: Usuario
}

export interface InvitacionInfo {
  alumnoNombre: string
  email: string
  entrenadorNombre: string
}
