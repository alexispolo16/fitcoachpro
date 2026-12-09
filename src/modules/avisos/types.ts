import type { ID } from '@/shared/types/common'

export type TipoAviso =
  | 'sesion'
  | 'rutina'
  | 'dieta'
  | 'reto'
  | 'insignia'
  | 'medicion'
  | 'asistencia'
  | 'pago'
  | 'acceso'

export interface Aviso {
  id: ID
  tipo: TipoAviso
  titulo: string
  detalle: string
  /** aaaa-mm-ddTHH:mm (hora local) */
  fecha: string
  leido: boolean
  /** Ruta de la app a la que lleva el aviso */
  enlace?: string
}
