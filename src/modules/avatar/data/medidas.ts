import type { Medicion } from '@/modules/seguimiento/types'
import { REGIONES, type RegionId, type RegionMedida } from './regiones'

export interface PuntoHistorial {
  medicionId: string
  fecha: string
  valor: number
}

/** Valor registrado (cm) de una región en una medición, o undefined si no se midió. */
export const valorDe = (m: Medicion | undefined, r: RegionMedida): number | undefined =>
  m?.[r.campo]

/** Todas las mediciones de una región, de la más reciente a la más antigua. */
export function historial(mediciones: Medicion[], r: RegionMedida): PuntoHistorial[] {
  return mediciones
    .filter((m) => m[r.campo] != null)
    .map((m) => ({ medicionId: m.id, fecha: m.fecha, valor: m[r.campo] as number }))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
}

/** Valores de todas las regiones de una medición (solo las registradas). */
export function valoresDe(m: Medicion | undefined): Partial<Record<RegionId, number>> {
  const out: Partial<Record<RegionId, number>> = {}
  if (!m) return out
  for (const r of REGIONES) {
    const v = m[r.campo]
    if (v != null) out[r.id] = v
  }
  return out
}

export interface Cambio {
  /** b − a, redondeado a 1 decimal */
  delta: number
  /** Dirección sin juicio de valor: subir o bajar no es bueno ni malo por sí solo */
  direccion: 'sube' | 'baja' | 'igual'
}

export function cambio(a?: number, b?: number): Cambio | null {
  if (a == null || b == null) return null
  const delta = Math.round((b - a) * 10) / 10
  return { delta, direccion: delta > 0 ? 'sube' : delta < 0 ? 'baja' : 'igual' }
}

/** Cuántas regiones tienen dato en la medición. */
export const regionesMedidas = (m: Medicion | undefined) => Object.keys(valoresDe(m)).length

export interface PropuestaGuardado {
  accion: 'actualizar' | 'crear' | 'imposible'
  medicionId?: string
  /** Datos base copiados de la medición más reciente cuando se crea una nueva */
  base?: { pesoKg: number; estaturaCm: number }
  motivo?: string
}

/**
 * Decide cómo guardar un valor para una fecha: actualizar la medición de ese día o crear una nueva
 * (copiando peso y estatura de la más cercana, porque son obligatorios). No inventa datos.
 */
export function proponerGuardado(mediciones: Medicion[], fecha: string): PropuestaGuardado {
  const existente = mediciones.find((m) => m.fecha === fecha)
  if (existente) return { accion: 'actualizar', medicionId: existente.id }
  if (mediciones.length === 0) {
    return {
      accion: 'imposible',
      motivo: 'Primero registra el peso y la estatura en la pestaña Medidas.',
    }
  }
  const cercana = [...mediciones].sort(
    (a, b) => Math.abs(a.fecha.localeCompare(fecha)) - Math.abs(b.fecha.localeCompare(fecha)),
  )
  const previa = [...mediciones].filter((m) => m.fecha < fecha).pop() ?? cercana[0]
  return { accion: 'crear', base: { pesoKg: previa.pesoKg, estaturaCm: previa.estaturaCm } }
}
