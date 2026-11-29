/**
 * Corte de una malla con un plano → contornos cerrados y su perímetro.
 * Sin dependencias: lo usan la app y el script de construcción del avatar.
 * Todas las posiciones son Float32Array planos (x, y, z) en la unidad de la malla.
 */
export type V3 = [number, number, number]

export interface Plano {
  /** Punto del plano */
  c: V3
  /** Normal unitaria */
  n: V3
}

export interface Contorno {
  /** Puntos en orden (cerrado) */
  puntos: V3[]
  /** Perímetro en la unidad de la malla */
  perimetro: number
  centro: V3
}

const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const clave = (p: V3) =>
  `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)},${Math.round(p[2] * 1e5)}`

/**
 * Todos los contornos en que el plano corta los triángulos.
 * `pos` son los vértices; `idx` los triángulos (3 índices por cara).
 * `region` (opcional) limita el trabajo a triángulos cuyo centro esté a < radio de `centro`.
 */
export function cortar(
  pos: Float32Array,
  idx: ArrayLike<number>,
  plano: Plano,
  region?: { centro: V3; radio: number },
): Contorno[] {
  const [nx, ny, nz] = plano.n
  const d = (i: number) =>
    (pos[i * 3] - plano.c[0]) * nx +
    (pos[i * 3 + 1] - plano.c[1]) * ny +
    (pos[i * 3 + 2] - plano.c[2]) * nz

  // Segmentos [a, b] por triángulo cortado
  const segs: Array<[V3, V3]> = []
  const vistos = new Set<string>()
  for (let t = 0; t < idx.length; t += 3) {
    const i0 = idx[t]
    const i1 = idx[t + 1]
    const i2 = idx[t + 2]
    const d0 = d(i0)
    const d1 = d(i1)
    const d2 = d(i2)
    if ((d0 > 0 && d1 > 0 && d2 > 0) || (d0 < 0 && d1 < 0 && d2 < 0)) continue
    if (region) {
      const cx = (pos[i0 * 3] + pos[i1 * 3] + pos[i2 * 3]) / 3
      const cy = (pos[i0 * 3 + 1] + pos[i1 * 3 + 1] + pos[i2 * 3 + 1]) / 3
      const cz = (pos[i0 * 3 + 2] + pos[i1 * 3 + 2] + pos[i2 * 3 + 2]) / 3
      if (
        Math.hypot(cx - region.centro[0], cy - region.centro[1], cz - region.centro[2]) >
        region.radio
      )
        continue
    }
    const pts: V3[] = []
    const arista = (a: number, b: number, da: number, db: number) => {
      if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
        const k = da / (da - db)
        pts.push([
          pos[a * 3] + (pos[b * 3] - pos[a * 3]) * k,
          pos[a * 3 + 1] + (pos[b * 3 + 1] - pos[a * 3 + 1]) * k,
          pos[a * 3 + 2] + (pos[b * 3 + 2] - pos[a * 3 + 2]) * k,
        ])
      } else if (da === 0) {
        pts.push([pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]])
      }
    }
    arista(i0, i1, d0, d1)
    arista(i1, i2, d1, d2)
    arista(i2, i0, d2, d0)
    // dedup por coincidencia exacta (vértice sobre el plano)
    const uniq = pts.filter((p, i) => pts.findIndex((q) => clave(q) === clave(p)) === i)
    if (uniq.length === 2) {
      // Un plano que pasa justo por vértices repite la arista en caras vecinas: se descarta
      const ka = clave(uniq[0])
      const kb = clave(uniq[1])
      const par = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`
      if (ka !== kb && !vistos.has(par)) {
        vistos.add(par)
        segs.push([uniq[0], uniq[1]])
      }
    }
  }

  // Unir segmentos en contornos por extremos coincidentes
  const mapa = new Map<string, number[]>()
  segs.forEach(([a, b], i) => {
    for (const p of [a, b]) {
      const k = clave(p)
      mapa.set(k, [...(mapa.get(k) ?? []), i])
    }
  })
  const usado = new Array(segs.length).fill(false)
  const contornos: Contorno[] = []
  for (let s = 0; s < segs.length; s++) {
    if (usado[s]) continue
    usado[s] = true
    const puntos: V3[] = [segs[s][0], segs[s][1]]
    let fin = segs[s][1]
    for (let guardia = 0; guardia < segs.length; guardia++) {
      const sig = (mapa.get(clave(fin)) ?? []).find((i) => !usado[i])
      if (sig === undefined) break
      usado[sig] = true
      const [a, b] = segs[sig]
      fin = clave(a) === clave(fin) ? b : a
      puntos.push(fin)
    }
    if (puntos.length < 4) continue
    let per = 0
    for (let i = 0; i < puntos.length; i++) per += dist(puntos[i], puntos[(i + 1) % puntos.length])
    const centro: V3 = [0, 0, 0]
    for (const p of puntos) for (let k = 0; k < 3; k++) centro[k] += p[k] / puntos.length
    contornos.push({ puntos, perimetro: per, centro })
  }
  return contornos
}

/** El contorno cuyo centro queda más cerca de `centro` (ignora cortes de otras zonas). */
export function contornoCercano(contornos: Contorno[], centro: V3): Contorno | null {
  let mejor: Contorno | null = null
  let dMin = Infinity
  for (const c of contornos) {
    const d = dist(c.centro, centro)
    if (d < dMin) {
      dMin = d
      mejor = c
    }
  }
  return mejor
}

/** Perímetro del contorno más cercano a `plano.c`, o null si el plano no corta la zona. */
export function perimetroEn(
  pos: Float32Array,
  idx: ArrayLike<number>,
  plano: Plano,
  radio: number,
): Contorno | null {
  return contornoCercano(cortar(pos, idx, plano, { centro: plano.c, radio }), plano.c)
}
