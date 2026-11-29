export type CategoriaIMC = 'Bajo peso' | 'Normal' | 'Sobrepeso' | 'Obesidad'

/** IMC = kg / m². Estatura en cm. Devuelve null si faltan datos. */
export function calcIMC(pesoKg?: number | null, estaturaCm?: number | null): number | null {
  if (!pesoKg || !estaturaCm || pesoKg <= 0 || estaturaCm <= 0) return null
  const m = estaturaCm / 100
  return Math.round((pesoKg / (m * m)) * 10) / 10
}

export function categoriaIMC(imc: number | null): CategoriaIMC | null {
  if (imc == null) return null
  if (imc < 18.5) return 'Bajo peso'
  if (imc < 25) return 'Normal'
  if (imc < 30) return 'Sobrepeso'
  return 'Obesidad'
}

/** Ritmo en min/km a partir de duración (min) y distancia (km). */
export function calcRitmo(duracionMin: number, distanciaKm: number): number | null {
  if (!duracionMin || !distanciaKm || distanciaKm <= 0) return null
  return duracionMin / distanciaKm
}

/** 5.5 → "5:30 min/km" */
export function formatRitmo(ritmo: number | null): string {
  if (ritmo == null) return '—'
  let min = Math.floor(ritmo)
  let seg = Math.round((ritmo - min) * 60)
  if (seg === 60) {
    min += 1
    seg = 0
  }
  return `${min}:${String(seg).padStart(2, '0')} min/km`
}

/**
 * % de avance hacia el peso objetivo, acotado a 0–100.
 * Funciona tanto para bajar como para subir de peso.
 */
export function avanceHaciaObjetivo(inicial: number, actual: number, objetivo: number): number {
  const total = objetivo - inicial
  if (total === 0) return 100
  const pct = ((actual - inicial) / total) * 100
  return Math.max(0, Math.min(100, Math.round(pct)))
}

export const diferencia = (actual?: number | null, anterior?: number | null) =>
  actual == null || anterior == null ? null : Math.round((actual - anterior) * 10) / 10

/** % de asistencia: asistió / (asistió + faltó). Las justificadas no penalizan. */
export function porcentajeAsistencia(
  estados: Array<'asistio' | 'falto' | 'justifico'>,
): number | null {
  const asistio = estados.filter((e) => e === 'asistio').length
  const faltó = estados.filter((e) => e === 'falto').length
  const base = asistio + faltó
  return base === 0 ? null : Math.round((asistio / base) * 100)
}
