/**
 * Fusión de músculos con la superficie del cuerpo (sin dependencias de three).
 *
 * En vez de apoyar elipsoides sueltos sobre el cuerpo, cada vértice de la malla base se desplaza
 * a lo largo de su normal hasta la superficie del músculo que lo contiene. Los desplazamientos de
 * varios músculos se combinan con un máximo suave (soft-max), así los relieves se funden en una
 * sola superficie continua. Además se colorea con el músculo dominante y se oscurecen los surcos
 * entre músculos.
 * Unidades: metros.
 */
export interface PiezaFusion {
  /** Centro */
  c: [number, number, number]
  /** Semiejes locales */
  r: [number, number, number]
  /** Matriz 3×3 mundo→local (filas), ya orientada al eje del músculo */
  inv: [number, number, number, number, number, number, number, number, number]
  color: [number, number, number]
  /** Intensidad del relieve de esta pieza (1 por defecto) */
  amp?: number
  /** Forma de caja redondeada (superelipsoide) en lugar de elipsoide */
  caja?: boolean
}

export interface EntradaFusion {
  pos: Float32Array
  nor: Float32Array
  col: Float32Array
  anillos: number
  segmentos: number
  piezas: PiezaFusion[]
  /** Dureza del soft-max (1/m): mayor = uniones más marcadas */
  k?: number
  /** Multiplica el relieve (1 = fiel a la forma del músculo) */
  ganancia?: number
  /** Desplazamiento máximo (m) */
  tope?: number
  /** Pasadas de suavizado del desplazamiento */
  suavizado?: number
}

/** Matriz mundo→local para un eje largo `eje` (alinea local Y con él), como filas. */
export function matrizInversa(eje: [number, number, number] | undefined): PiezaFusion['inv'] {
  if (!eje) return [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const l = Math.hypot(...eje) || 1
  const y = [eje[0] / l, eje[1] / l, eje[2] / l]
  // Rotación mínima de (0,1,0) a y: fórmula de Rodrigues
  const ax = [1 * y[2] - 0 * y[1], 0 * y[0] - 0 * y[2], 0 * y[1] - 1 * y[0]] // (0,1,0) × y → (y[2], 0, -y[0])
  const s = Math.hypot(ax[0], ax[1], ax[2])
  const c = y[1]
  if (s < 1e-9) return c > 0 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : [1, 0, 0, 0, -1, 0, 0, 0, -1]
  const k = [ax[0] / s, ax[1] / s, ax[2] / s]
  const K = [0, -k[2], k[1], k[2], 0, -k[0], -k[1], k[0], 0]
  const K2 = [
    K[0] * K[0] + K[1] * K[3] + K[2] * K[6],
    K[0] * K[1] + K[1] * K[4] + K[2] * K[7],
    K[0] * K[2] + K[1] * K[5] + K[2] * K[8],
    K[3] * K[0] + K[4] * K[3] + K[5] * K[6],
    K[3] * K[1] + K[4] * K[4] + K[5] * K[7],
    K[3] * K[2] + K[4] * K[5] + K[5] * K[8],
    K[6] * K[0] + K[7] * K[3] + K[8] * K[6],
    K[6] * K[1] + K[7] * K[4] + K[8] * K[7],
    K[6] * K[2] + K[7] * K[5] + K[8] * K[8],
  ]
  // R = I + s K + (1 − c) K²  (local→mundo). La inversa es la traspuesta.
  const R = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(
    (i) => (i % 4 === 0 ? 1 : 0) + s * K[i] + (1 - c) * K2[i],
  )
  return [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

/** Distancia (m) a lo largo de la normal hasta el borde exterior de la pieza, o 0 si el punto está fuera. */
function salida(
  p: PiezaFusion,
  px: number,
  py: number,
  pz: number,
  nx: number,
  ny: number,
  nz: number,
) {
  const dx = px - p.c[0]
  const dy = py - p.c[1]
  const dz = pz - p.c[2]
  const m = p.inv
  const q0x = (m[0] * dx + m[1] * dy + m[2] * dz) / p.r[0]
  const q0y = (m[3] * dx + m[4] * dy + m[5] * dz) / p.r[1]
  const q0z = (m[6] * dx + m[7] * dy + m[8] * dz) / p.r[2]
  const dnx = (m[0] * nx + m[1] * ny + m[2] * nz) / p.r[0]
  const dny = (m[3] * nx + m[4] * ny + m[5] * nz) / p.r[1]
  const dnz = (m[6] * nx + m[7] * ny + m[8] * nz) / p.r[2]

  if (!p.caja) {
    const c0 = q0x * q0x + q0y * q0y + q0z * q0z - 1
    if (c0 > 0) return 0
    const a = dnx * dnx + dny * dny + dnz * dnz
    const b = q0x * dnx + q0y * dny + q0z * dnz
    const disc = b * b - a * c0
    if (disc <= 0) return 0
    // Falda suave: el relieve nace de forma gradual en el borde del músculo
    const rq = Math.sqrt(c0 + 1)
    return Math.max(0, (-b + Math.sqrt(disc)) / a) * smooth(0, 0.34, 1 - rq)
  }
  // Caja redondeada: superelipsoide de orden 4, resuelta por bisección
  const f = (t: number) => {
    const x = q0x + t * dnx
    const y = q0y + t * dny
    const z = q0z + t * dnz
    return x ** 4 + y ** 4 + z ** 4 - 1
  }
  if (f(0) > 0) return 0
  const rq = Math.pow(q0x ** 4 + q0y ** 4 + q0z ** 4, 0.25)
  const falda = smooth(0, 0.34, 1 - rq)
  let lo = 0
  let hi = 0.05
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2
    if (f(mid) < 0) lo = mid
    else hi = mid
  }
  return lo * falda
}

export function fusionarMusculos(e: EntradaFusion) {
  const { pos, nor, col, anillos, segmentos, piezas } = e
  const k = e.k ?? 240
  const n = anillos * segmentos
  const D = new Float32Array(n)
  const nuevoCol = new Float32Array(col)
  const rMax = piezas.map((p) => Math.max(...p.r) * 1.02)

  for (let v = 0; v < n; v++) {
    const px = pos[v * 3]
    const py = pos[v * 3 + 1]
    const pz = pos[v * 3 + 2]
    const nx = nor[v * 3]
    const ny = nor[v * 3 + 1]
    const nz = nor[v * 3 + 2]

    let suma = 0
    let t1 = 0
    let t2 = 0
    let cr = 0
    let cg = 0
    let cb = 0
    let wTot = 0
    for (let i = 0; i < piezas.length; i++) {
      const p = piezas[i]
      const ddx = px - p.c[0]
      const ddy = py - p.c[1]
      const ddz = pz - p.c[2]
      if (ddx * ddx + ddy * ddy + ddz * ddz > rMax[i] * rMax[i]) continue
      const t = salida(p, px, py, pz, nx, ny, nz) * (p.amp ?? 1)
      if (t <= 0) continue
      const w = Math.exp(k * t) - 1
      suma += w
      const ww = w * smooth(0, 0.006, t)
      cr += p.color[0] * ww
      cg += p.color[1] * ww
      cb += p.color[2] * ww
      wTot += ww
      if (t > t1) {
        t2 = t1
        t1 = t
      } else if (t > t2) t2 = t
    }
    D[v] = Math.min(e.tope ?? 0.045, (Math.log(1 + suma) / k) * (e.ganancia ?? 1))

    if (wTot > 0) {
      const cubre = Math.min(1, wTot / (suma || 1)) * smooth(0, 0.004, t1)
      nuevoCol[v * 3] = col[v * 3] * (1 - cubre) + (cr / wTot) * cubre
      nuevoCol[v * 3 + 1] = col[v * 3 + 1] * (1 - cubre) + (cg / wTot) * cubre
      nuevoCol[v * 3 + 2] = col[v * 3 + 2] * (1 - cubre) + (cb / wTot) * cubre
      // Surcos: oscurece los bordes del músculo y las uniones entre dos músculos
      const borde = 0.82 + 0.18 * smooth(0.0004, 0.0042, t1)
      const union = t2 > 0 ? 1 - 0.16 * (1 - smooth(0, 0.0035, Math.abs(t1 - t2))) : 1
      const f = borde * union
      nuevoCol[v * 3] *= f
      nuevoCol[v * 3 + 1] *= f
      nuevoCol[v * 3 + 2] *= f
    }
  }

  // Suavizado del desplazamiento en la rejilla (anillos × segmentos)
  const pasadas = e.suavizado ?? 1
  let A = D
  for (let it = 0; it < pasadas; it++) {
    const B = new Float32Array(n)
    for (let r = 0; r < anillos; r++) {
      for (let s = 0; s < segmentos; s++) {
        const i = r * segmentos + s
        const izq = r * segmentos + ((s + segmentos - 1) % segmentos)
        const der = r * segmentos + ((s + 1) % segmentos)
        const arr = r > 0 ? i - segmentos : i
        const abj = r < anillos - 1 ? i + segmentos : i
        B[i] = 0.5 * A[i] + 0.125 * (A[izq] + A[der] + A[arr] + A[abj])
      }
    }
    A = B
  }

  const out = new Float32Array(pos)
  for (let v = 0; v < n; v++) {
    out[v * 3] += nor[v * 3] * A[v]
    out[v * 3 + 1] += nor[v * 3 + 1] * A[v]
    out[v * 3 + 2] += nor[v * 3 + 2] * A[v]
  }
  return { pos: out, col: nuevoCol, desplazamiento: A }
}
