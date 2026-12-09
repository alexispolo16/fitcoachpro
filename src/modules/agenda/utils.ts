import type { Horario, Sede } from './types'

const minutos = (hora: string) => {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

export const fin = (h: Pick<Horario, 'hora' | 'duracionMin'>) => {
  const total = minutos(h.hora) + h.duracionMin
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

const solapan = (a: Horario, b: Horario) =>
  a.dia === b.dia &&
  minutos(a.hora) < minutos(b.hora) + b.duracionMin &&
  minutos(b.hora) < minutos(a.hora) + a.duracionMin

export interface Cruce {
  tipo: 'alumno' | 'sede'
  mensaje: string
}

/**
 * Cruces de un horario contra el resto:
 *  - alumno: el mismo alumno ya tiene otra sesión que se solapa (en cualquier sede).
 *  - sede: la sede supera su capacidad en ese tramo.
 */
export function cruces(h: Horario, todos: Horario[], sedes: Sede[]): Cruce[] {
  const otros = todos.filter((x) => x.id !== h.id && solapan(h, x))
  const res: Cruce[] = []
  if (otros.some((x) => x.alumnoId === h.alumnoId)) {
    res.push({
      tipo: 'alumno',
      mensaje: 'El alumno ya tiene otra sesión que se solapa con este horario.',
    })
  }
  const sede = sedes.find((s) => s.id === h.sedeId)
  const enSede = otros.filter((x) => x.sedeId === h.sedeId).length + 1
  if (sede && enSede > sede.capacidad) {
    res.push({
      tipo: 'sede',
      mensaje: `${sede.nombre} admite ${sede.capacidad} alumnos a la vez y tendría ${enSede}.`,
    })
  }
  return res
}

/** Un cruce del mismo alumno impide guardar (no puede estar en dos sesiones a la vez); el de la sede solo advierte. */
export const hayBloqueo = (c: Cruce[]) => c.some((x) => x.tipo === 'alumno')

export function crucesPorHorario(horarios: Horario[], sedes: Sede[]) {
  const mapa = new Map<string, Cruce[]>()
  horarios.forEach((h) => {
    const c = cruces(h, horarios, sedes)
    if (c.length) mapa.set(h.id, c)
  })
  return mapa
}

export interface FilaDia {
  dia: number
  activo: boolean
  /** '' = usa la hora general */
  hora: string
  /** '' = usa la sede general */
  sedeId: string
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/

/** Validaciones de la asignación de varios días (mensajes en español). */
export function validarAsignacion(v: {
  alumnoId: string
  sedeId: string
  hora: string
  duracionMin: number
  filas: FilaDia[]
}): string[] {
  const errores: string[] = []
  const activas = v.filas.filter((f) => f.activo)
  if (!v.alumnoId) errores.push('Elige un alumno.')
  if (activas.length === 0) errores.push('Marca al menos un día.')
  if (!Number.isFinite(v.duracionMin) || v.duracionMin < 15 || v.duracionMin > 240)
    errores.push('La duración debe estar entre 15 y 240 minutos.')
  if (activas.some((f) => !(f.sedeId || v.sedeId))) errores.push('Elige la sede.')
  if (activas.some((f) => !HORA.test(f.hora || v.hora)))
    errores.push('Escribe una hora válida en cada día marcado.')
  return errores
}
