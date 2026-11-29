import type { RegionId } from '../data/regiones'
import type { Contorno3D } from './motor'
import type { V3 } from './corte'

/**
 * Región más cercana a un punto de la superficie del cuerpo (coordenadas locales del modelo, en metros).
 * Mide la distancia al contorno de cada región, así cualquier clic cerca de la «cinta» la selecciona.
 */
export function regionMasCercana(
  punto: V3,
  contornos: Partial<Record<RegionId, Contorno3D>>,
  maxDistancia = 0.1,
): RegionId | null {
  let mejor: RegionId | null = null
  let dMin = maxDistancia
  for (const [id, c] of Object.entries(contornos) as Array<[RegionId, Contorno3D]>) {
    for (const p of c.puntos) {
      const d = Math.hypot(p[0] - punto[0], p[1] - punto[1], p[2] - punto[2])
      if (d < dMin) {
        dMin = d
        mejor = id
      }
    }
  }
  return mejor
}

/** Agrupa vértices que comparten posición (las costuras de UV duplican vértices). */
export function gruposDePosicion(pos: Float32Array): Int32Array {
  const mapa = new Map<string, number>()
  const grupos = new Int32Array(pos.length / 3)
  for (let i = 0; i < grupos.length; i++) {
    const k = `${Math.round(pos[i * 3] * 1e5)},${Math.round(pos[i * 3 + 1] * 1e5)},${Math.round(pos[i * 3 + 2] * 1e5)}`
    let g = mapa.get(k)
    if (g === undefined) {
      g = mapa.size
      mapa.set(k, g)
    }
    grupos[i] = g
  }
  return grupos
}

/** Promedia las normales de los vértices del mismo grupo para que la costura no se note. */
export function soldarNormales(normales: Float32Array, grupos: Int32Array) {
  const n = Math.max(...grupos) + 1
  const acc = new Float32Array(n * 3)
  for (let i = 0; i < grupos.length; i++)
    for (let k = 0; k < 3; k++) acc[grupos[i] * 3 + k] += normales[i * 3 + k]
  for (let g = 0; g < n; g++) {
    const l = Math.hypot(acc[g * 3], acc[g * 3 + 1], acc[g * 3 + 2]) || 1
    acc[g * 3] /= l
    acc[g * 3 + 1] /= l
    acc[g * 3 + 2] /= l
  }
  for (let i = 0; i < grupos.length; i++)
    for (let k = 0; k < 3; k++) normales[i * 3 + k] = acc[grupos[i] * 3 + k]
}
