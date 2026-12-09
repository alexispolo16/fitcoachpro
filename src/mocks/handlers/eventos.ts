import type { AccionAuditoria } from '@/modules/auditoria/types'
import type { TipoAviso } from '@/modules/avisos/types'
import { db, uid } from '../db'
import type { UserRecord } from '../seed'

const pad = (n: number) => String(n).padStart(2, '0')
export const ahoraISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** Registra una acción crítica con usuario, fecha y hora (RNF11). */
export function auditar(u: UserRecord, accion: AccionAuditoria, detalle: string) {
  db.auditoria.push({
    id: uid('au'),
    entrenadorId: u.rol === 'ALUMNO' ? (u.entrenadorId ?? u.id) : u.id,
    usuarioNombre: u.nombre,
    accion,
    detalle,
    fecha: ahoraISO(),
  })
}

/** Crea un aviso persistente para un usuario (HU22 · notificaciones por evento). */
export function avisar(
  usuarioId: string | undefined,
  tipo: TipoAviso,
  titulo: string,
  detalle: string,
  enlace?: string,
) {
  if (!usuarioId) return
  db.avisos.push({
    id: uid('av'),
    usuarioId,
    tipo,
    titulo,
    detalle,
    fecha: ahoraISO().slice(0, 16),
    leido: false,
    enlace,
  })
}

export const usuarioDeAlumno = (alumnoId: string) => db.users.find((u) => u.alumnoId === alumnoId)
