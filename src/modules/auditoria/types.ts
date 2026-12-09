import type { ID } from '@/shared/types/common'

export type AccionAuditoria =
  | 'alta_alumno'
  | 'edicion_alumno'
  | 'baja_alumno'
  | 'reactivacion_alumno'
  | 'invitacion'
  | 'cambio_dieta'
  | 'asignacion_rutina'

export const ACCION_LABEL: Record<AccionAuditoria, string> = {
  alta_alumno: 'Alta de alumno',
  edicion_alumno: 'Edición de alumno',
  baja_alumno: 'Baja de alumno',
  reactivacion_alumno: 'Reactivación de alumno',
  invitacion: 'Invitación enviada',
  cambio_dieta: 'Cambio de dieta',
  asignacion_rutina: 'Rutina asignada',
}

/** Acción crítica registrada con usuario, fecha y hora (RNF11). */
export interface RegistroAuditoria {
  id: ID
  entrenadorId: ID
  usuarioNombre: string
  accion: AccionAuditoria
  detalle: string
  /** aaaa-mm-ddTHH:mm:ss (hora local) */
  fecha: string
}
