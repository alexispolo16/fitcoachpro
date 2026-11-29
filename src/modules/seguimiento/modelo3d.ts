import type { MedidasModelo } from './modelo'

/**
 * Geometría del cuerpo 3D (sin dependencias de three: solo números, fácil de probar).
 * Cada parte es un "loft": una pila de secciones elípticas (estaciones) a lo largo de una
 * trayectoria. Las semiejes se calculan para que el perímetro de la elipse sea EXACTAMENTE
 * la circunferencia medida del alumno.
 * Unidades: cm. Eje Y hacia arriba, el cuerpo mira hacia +Z. La derecha de la persona queda en −X.
 */

export interface Estacion {
  y: number
  cx: number
  cz: number
  rx: number
  rz: number
}

export type ZonaCuerpo = 'torso' | 'pierna' | 'brazo'

export interface ParteCuerpo {
  id: string
  zona: ZonaCuerpo
  /** −1 = derecha de la persona, 1 = izquierda, 0 = línea media */
  lado: -1 | 0 | 1
  /** De abajo hacia arriba (y creciente) */
  estaciones: Estacion[]
}

export type Sexo = 'hombre' | 'mujer'

export interface Cuerpo3DDatos {
  alturaCm: number
  partes: ParteCuerpo[]
  pies: Array<{ lado: -1 | 1; x: number; z: number }>
  manos: Array<{ lado: -1 | 1; x: number; y: number }>
  cabeza: { y: number; z: number; rx: number }
}

/** Perímetro de una elipse (aproximación de Ramanujan, error < 0,01 %). */
export const perimetroElipse = (a: number, b: number) =>
  Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)))

/** Semiejes (a horizontal, b en profundidad) de una elipse con perímetro `circ` y proporción b/a. */
export function semiejes(circ: number, ratio: number) {
  const a = circ / perimetroElipse(1, ratio)
  return { a, b: a * ratio }
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** Interpolación Catmull-Rom de un valor entre p1 y p2. */
const cr = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  0.5 *
  (2 * p1 +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t)

/** Inserta `sub` estaciones entre cada par para suavizar la silueta. */
export function densificar(est: Estacion[], sub = 5): Estacion[] {
  const ord = [...est].sort((a, b) => a.y - b.y)
  const n = ord.length
  const out: Estacion[] = []
  for (let i = 0; i < n - 1; i++) {
    const p0 = ord[Math.max(i - 1, 0)]
    const p1 = ord[i]
    const p2 = ord[i + 1]
    const p3 = ord[Math.min(i + 2, n - 1)]
    for (let k = 0; k < sub; k++) {
      const t = k / sub
      out.push({
        y: cr(p0.y, p1.y, p2.y, p3.y, t),
        cx: cr(p0.cx, p1.cx, p2.cx, p3.cx, t),
        cz: cr(p0.cz, p1.cz, p2.cz, p3.cz, t),
        rx: Math.max(0.2, cr(p0.rx, p1.rx, p2.rx, p3.rx, t)),
        rz: Math.max(0.2, cr(p0.rz, p1.rz, p2.rz, p3.rz, t)),
      })
    }
  }
  out.push(ord[n - 1])
  return out
}

/** Interpola la estación de una parte a una altura dada (cm). */
export function estacionEn(parte: ParteCuerpo, y: number): Estacion {
  const e = parte.estaciones
  if (y <= e[0].y) return e[0]
  if (y >= e[e.length - 1].y) return e[e.length - 1]
  let i = 0
  while (e[i + 1].y < y) i++
  const a = e[i]
  const b = e[i + 1]
  const t = (y - a.y) / (b.y - a.y || 1)
  const l = (p: number, q: number) => p + (q - p) * t
  return { y, cx: l(a.cx, b.cx), cz: l(a.cz, b.cz), rx: l(a.rx, b.rx), rz: l(a.rz, b.rz) }
}

/** % de grasa estimado (Deurenberg, adulto de ~30 años) cuando no se registró. */
export const estimarGrasa = (imc: number, sexo: Sexo) =>
  clamp(1.2 * imc + 0.23 * 30 - (sexo === 'hombre' ? 10.8 : 0) - 5.4, 5, 55)

/** Espesor (cm) de la capa de grasa subcutánea según el % de grasa corporal. */
export const espesorGrasa = (grasaPct: number) => clamp((grasaPct - 6) * 0.075, 0.25, 3)

/**
 * Cuerpo "sin grasa": resta el espesor subcutáneo a cada sección (la cabeza no cambia).
 * Es la base sobre la que se colocan los músculos.
 */
export function sinGrasa(c: Cuerpo3DDatos, espesor: number): Cuerpo3DDatos {
  const H = c.alturaCm
  const reducir = (e: Estacion): Estacion => {
    const k = Math.min(1, Math.max(0, (0.87 * H - e.y) / (0.04 * H)))
    const t = espesor * k
    return { ...e, rx: Math.max(e.rx * 0.6, e.rx - t), rz: Math.max(e.rz * 0.6, e.rz - t) }
  }
  return { ...c, partes: c.partes.map((p) => ({ ...p, estaciones: p.estaciones.map(reducir) })) }
}

const est = (y: number, cx: number, cz: number, rx: number, rz: number): Estacion => ({
  y,
  cx,
  cz,
  rx,
  rz,
})

export function construirCuerpo3D(
  m: MedidasModelo,
  sexo: Sexo = 'hombre',
  /** Multiplica las estaciones intermedias: más densidad = malla más fina */
  densidad = 1,
): Cuerpo3DDatos {
  const sub = (n: number) => Math.max(2, Math.round(n * densidad))
  const mujer = sexo === 'mujer'
  const H = m.estaturaCm
  const f = (frac: number) => frac * H
  const { c, imc } = m

  // Secciones del tronco: la profundidad crece con el IMC (abdomen), manteniendo la circunferencia.
  const pecho = semiejes(c.pechoCm, clamp(0.66 + 0.01 * (imc - 22), 0.6, 0.82))
  const cintura = semiejes(c.cinturaCm, clamp(0.58 + 0.02 * (imc - 20), 0.6, 0.95))
  const cadera = semiejes(c.caderaCm, clamp(0.66 + 0.012 * (imc - 22), 0.62, 0.88))
  const brazoProm = (c.brazoDerCm + c.brazoIzqCm) / 2
  const hombro = {
    a: pecho.a + (mujer ? 2.4 : 4.2) + Math.max(0, brazoProm - 30) * 0.2,
    b: pecho.b * 0.84,
  }
  const cuello = semiejes((mujer ? 30 : 33) + 0.1 * (c.pechoCm - 90), 0.92)

  const hs = mujer ? 0.93 : 1
  const torso: Estacion[] = [
    est(f(1.0), 0, 0.5, 0.9 * hs, 1.0 * hs),
    est(f(0.985), 0, 0.8, 5.6 * hs, 6.9 * hs),
    est(f(0.955), 0, 0.9, 7.4 * hs, 9.0 * hs),
    est(f(0.925), 0, 1.0, 7.7 * hs, 9.6 * hs),
    est(f(0.896), 0, 1.3, 6.6 * hs, 8.7 * hs),
    est(f(0.872), 0, 1.9, 4.9 * hs, 6.2 * hs),
    est(f(0.856), 0, 0.4, cuello.a, cuello.b),
    est(f(0.842), 0, 0.2, cuello.a * 1.1, cuello.b * 1.1),
    est(f(0.832), 0, 0, cuello.a * 1.55, cuello.b * 1.4),
    est(f(0.822), 0, 0, (cuello.a + hombro.a) * 0.42, hombro.b * 0.8),
    est(f(0.812), 0, 0, hombro.a * 0.8, hombro.b * 0.88),
    est(f(0.8), 0, 0, hombro.a, hombro.b),
    est(f(0.765), 0, 0.3, (hombro.a + pecho.a) / 2 + 0.4, pecho.b * 0.96),
    est(f(0.72), 0, 0.6, pecho.a, pecho.b),
    est(f(0.66), 0, 0.3, (pecho.a + cintura.a) / 2, (pecho.b + cintura.b) / 2),
    est(f(0.615), 0, 0, cintura.a, cintura.b),
    est(f(0.565), 0, -0.4, (cintura.a + cadera.a) / 2, (cintura.b + cadera.b) / 2),
    est(f(0.515), 0, -1, cadera.a, cadera.b),
    est(f(0.485), 0, -0.8, cadera.a * 0.97, cadera.b * 0.92),
    est(f(0.462), 0, -0.4, cadera.a * 0.86, cadera.b * 0.8),
  ]

  const partes: ParteCuerpo[] = [
    { id: 'torso', zona: 'torso', lado: 0, estaciones: densificar(torso, sub(9)) },
  ]
  const pies: Cuerpo3DDatos['pies'] = []
  const manos: Cuerpo3DDatos['manos'] = []

  for (const s of [-1, 1] as const) {
    const L = s === -1 ? 'Der' : 'Izq'
    const brazoC = c[`brazo${L}Cm` as const]
    const anteC = c[`antebrazo${L}Cm` as const]
    const musloC = c[`muslo${L}Cm` as const]
    const piernaC = c[`pierna${L}Cm` as const]

    // Pierna
    const xp = (k: number) => s * cadera.a * k
    const pr = (circ: number, ratio: number, y: number, k: number, cz = 0) => {
      const e = semiejes(circ, ratio)
      return est(y, xp(k), cz, e.a, e.b)
    }
    const rodilla = Math.max(musloC * 0.6, piernaC * 0.92)
    const tobillo = Math.max(piernaC * 0.58, 20)
    partes.push({
      id: `pierna${s}`,
      zona: 'pierna',
      lado: s,
      estaciones: densificar(
        [
          pr(tobillo * 1.05, 0.9, f(0.03), 0.42),
          pr(tobillo, 0.9, f(0.075), 0.42),
          pr(piernaC * 0.75, 0.9, f(0.15), 0.43, -0.6),
          pr(piernaC * 0.97, 0.9, f(0.22), 0.44, -1.2),
          pr(rodilla, 0.92, f(0.285), 0.44),
          pr(musloC * 0.82, 0.93, f(0.36), 0.46, 0.4),
          pr(musloC * 0.97, 0.94, f(0.44), 0.48, 0.4),
          pr(musloC * 1.04, 0.95, f(0.505), 0.5),
        ],
        sub(7),
      ),
    })
    pies.push({ lado: s, x: xp(0.42), z: 4.2 })

    // Brazo: ligera abertura (postura en A) para que no se funda con la cadera
    const drop = (y: number) => Math.max(0, f(0.81) - y) * 0.27
    const ar = (circ: number, ratio: number, y: number) => {
      const e = semiejes(circ, ratio)
      return est(y, s * (hombro.a - 3.2 + drop(y)), 0, e.a, e.b)
    }
    const codo = Math.max(brazoC * 0.78, anteC * 0.92)
    const muneca = Math.max(anteC * 0.55, 14)
    partes.push({
      id: `brazo${s}`,
      zona: 'brazo',
      lado: s,
      estaciones: densificar(
        [
          ar(muneca, 0.8, f(0.47)),
          ar(anteC * 0.8, 0.82, f(0.53)),
          ar(anteC, 0.86, f(0.6)),
          ar(codo, 0.92, f(0.625)),
          ar(brazoC * 0.86, 0.95, f(0.675)),
          ar(brazoC, 0.96, f(0.745)),
          ar(brazoC * 1.04, 0.95, f(0.81)),
        ],
        sub(7),
      ),
    })
    manos.push({ lado: s, x: s * (hombro.a - 3.2 + drop(f(0.47)) + 0.8), y: f(0.47) })
  }

  return { alturaCm: H, partes, pies, manos, cabeza: { y: f(0.912), z: 1.2, rx: 7.6 * hs } }
}
