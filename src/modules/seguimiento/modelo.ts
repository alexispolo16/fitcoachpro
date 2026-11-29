import type { CampoMedida, Medicion } from './types'

/**
 * Modelo corporal paramétrico (vista frontal). Convierte las medidas del alumno en una silueta SVG.
 * Todo está en centímetros hasta el último paso, donde se multiplica por ESCALA.
 */
export const ESCALA = 2.35 // px por cm
export const ANCHO = 330
export const ALTO = 470
export const SUELO = 460
export const CX = 120

export interface MedidasModelo {
  pesoKg: number
  estaturaCm: number
  imc: number
  /** Circunferencias en cm */
  c: Record<Exclude<CampoMedida, 'grasaPct'>, number>
  /** Campos que no se registraron y se estimaron a partir del IMC */
  estimadas: Array<Exclude<CampoMedida, 'grasaPct'>>
}

type Campo = Exclude<CampoMedida, 'grasaPct'>

/** Regresiones lineales sencillas sobre el IMC para rellenar medidas que faltan. */
const POR_IMC: Record<Campo, (imc: number) => number> = {
  pechoCm: (i) => 60 + 1.5 * i,
  cinturaCm: (i) => 45 + 1.4 * i,
  caderaCm: (i) => 55 + 1.6 * i,
  brazoDerCm: (i) => 15 + 0.65 * i,
  brazoIzqCm: (i) => 15 + 0.65 * i,
  antebrazoDerCm: (i) => 12 + 0.55 * i,
  antebrazoIzqCm: (i) => 12 + 0.55 * i,
  musloDerCm: (i) => 22 + 1.35 * i,
  musloIzqCm: (i) => 22 + 1.35 * i,
  piernaDerCm: (i) => 22 + 0.6 * i,
  piernaIzqCm: (i) => 22 + 0.6 * i,
}

const ESPEJO: Partial<Record<Campo, Campo>> = {
  brazoDerCm: 'brazoIzqCm',
  brazoIzqCm: 'brazoDerCm',
  antebrazoDerCm: 'antebrazoIzqCm',
  antebrazoIzqCm: 'antebrazoDerCm',
  musloDerCm: 'musloIzqCm',
  musloIzqCm: 'musloDerCm',
  piernaDerCm: 'piernaIzqCm',
  piernaIzqCm: 'piernaDerCm',
}

export function medidasDeModelo(m: Medicion): MedidasModelo {
  const estimadas: Campo[] = []
  const c = {} as Record<Campo, number>
  for (const k of Object.keys(POR_IMC) as Campo[]) {
    const propio = m[k]
    const lado = ESPEJO[k] ? m[ESPEJO[k]!] : undefined
    if (propio != null) c[k] = propio
    else {
      c[k] = lado ?? Math.round(POR_IMC[k](m.imc))
      estimadas.push(k)
    }
  }
  return { pesoKg: m.pesoKg, estaturaCm: m.estaturaCm, imc: m.imc, c, estimadas }
}

/** Ancho frontal (cm) de un tronco elíptico a partir de su circunferencia. */
export const anchoTronco = (circ: number) => circ * 0.371
/** Ancho frontal (cm) de una extremidad, aproximada a un círculo. */
export const anchoExtremidad = (circ: number) => circ / Math.PI

type Pt = [number, number]
const f1 = (n: number) => n.toFixed(1)

/** Curva cerrada suave (Catmull-Rom → Bézier) que pasa por los puntos. */
export function suave(pts: Pt[]): string {
  const n = pts.length
  let d = `M${f1(pts[0][0])},${f1(pts[0][1])}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${f1(c1[0])},${f1(c1[1])} ${f1(c2[0])},${f1(c2[1])} ${f1(p2[0])},${f1(p2[1])}`
  }
  return `${d}Z`
}

/** Cápsula cónica entre dos puntos, con anchos distintos en cada extremo. */
export function capsula(x1: number, y1: number, x2: number, y2: number, w1: number, w2: number) {
  const dx = x2 - x1
  const dy = y2 - y1
  const L = Math.hypot(dx, dy) || 1
  const px = -dy / L
  const py = dx / L
  const r1 = w1 / 2
  const r2 = w2 / 2
  const a1: Pt = [x1 + px * r1, y1 + py * r1]
  const b1: Pt = [x1 - px * r1, y1 - py * r1]
  const a2: Pt = [x2 + px * r2, y2 + py * r2]
  const b2: Pt = [x2 - px * r2, y2 - py * r2]
  return (
    `M${f1(a1[0])},${f1(a1[1])} L${f1(a2[0])},${f1(a2[1])} ` +
    `A${f1(r2)},${f1(r2)} 0 0 0 ${f1(b2[0])},${f1(b2[1])} L${f1(b1[0])},${f1(b1[1])} ` +
    `A${f1(r1)},${f1(r1)} 0 0 0 ${f1(a1[0])},${f1(a1[1])}Z`
  )
}

const elipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${f1(cx - rx)},${f1(cy)} a${f1(rx)},${f1(ry)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry)} 0 1,0 ${f1(-2 * rx)},0Z`

export interface Guia {
  id: 'pecho' | 'cintura' | 'cadera'
  etiqueta: string
  cm: number
  y: number
  x1: number
}

export interface Figura {
  /** Trazados que, juntos, forman la silueta */
  partes: Array<{ id: string; d: string }>
  guias: Guia[]
  /** Ancho (px) del torso en la cintura, útil para pruebas y comparaciones */
  anchoCinturaPx: number
}

export function construirFigura(m: MedidasModelo): Figura {
  const { c } = m
  const H = m.estaturaCm * ESCALA
  const top = SUELO - H
  const Y = (f: number) => top + f * H
  const X = (cm: number) => cm * ESCALA

  const ch = anchoTronco(c.pechoCm)
  const wa = anchoTronco(c.cinturaCm)
  const hi = anchoTronco(c.caderaCm)
  const armPromedio = (c.brazoDerCm + c.brazoIzqCm) / 2
  const sh = ch + 7 + Math.max(0, armPromedio - 30) * 0.15
  const nk = 10.5 + 0.05 * (c.pechoCm - 90)

  // Torso: lado izquierdo de arriba abajo y lado derecho de abajo arriba.
  const mitad: Array<[number, number]> = [
    [0.145, nk / 2],
    [0.172, (nk / 2 + sh / 2) / 2 + 0.8],
    [0.198, sh / 2],
    [0.27, ch / 2],
    [0.33, (ch / 2 + wa / 2) / 2],
    [0.385, wa / 2],
    [0.45, (wa / 2 + hi / 2) / 2],
    [0.5, hi / 2],
    [0.545, (hi / 2) * 0.96],
  ]
  const izq: Pt[] = mitad.map(([f, w]) => [CX - X(w), Y(f)])
  const der: Pt[] = [...mitad].reverse().map(([f, w]) => [CX + X(w), Y(f)])
  const partes: Figura['partes'] = [{ id: 'torso', d: suave([...izq, ...der]) }]

  // Cabeza y cuello
  partes.push({ id: 'cabeza', d: elipse(CX, Y(0.065), X(7.6), 0.066 * H) })
  partes.push({ id: 'cuello', d: capsula(CX, Y(0.11), CX, Y(0.16), X(nk * 0.95), X(nk)) })

  for (const s of [-1, 1] as const) {
    const lado = s === -1 ? 'Der' : 'Izq' // la derecha de la persona queda a la izquierda de la imagen
    const brazoW = anchoExtremidad(c[`brazo${lado}Cm` as Campo])
    const anteW = anchoExtremidad(c[`antebrazo${lado}Cm` as Campo])
    const musloW = anchoExtremidad(c[`muslo${lado}Cm` as Campo])
    const piernaW = anchoExtremidad(c[`pierna${lado}Cm` as Campo])

    // Brazo: hombro → codo → muñeca → mano
    const hombro: Pt = [CX + s * X(sh / 2 - brazoW / 2 + 0.6), Y(0.208)]
    const codo: Pt = [CX + s * X(sh / 2 + 1.6), Y(0.385)]
    const muneca: Pt = [CX + s * X(sh / 2 + 2.8), Y(0.52)]
    partes.push({ id: `brazo${s}`, d: capsula(...hombro, ...codo, X(brazoW), X(brazoW * 0.9)) })
    partes.push({ id: `antebrazo${s}`, d: capsula(...codo, ...muneca, X(anteW), X(anteW * 0.6)) })
    partes.push({ id: `mano${s}`, d: elipse(muneca[0] + s * X(0.4), Y(0.553), X(2.7), 0.026 * H) })

    // Pierna: polígono suave desde el muslo hasta el tobillo
    const centro = hi * 0.27
    const rodillaW = Math.max(musloW * 0.58, piernaW * 0.9)
    const tobilloW = Math.max(piernaW * 0.5, 5)
    const tramos: Array<[number, number, number]> = [
      [0.515, centro, musloW / 2],
      [0.6, centro * 0.97, (musloW / 2) * 0.95],
      [0.72, centro * 0.9, rodillaW / 2],
      [0.795, centro * 0.88, piernaW / 2],
      [0.9, centro * 0.85, (piernaW / 2) * 0.62],
      [0.962, centro * 0.85, tobilloW / 2],
    ]
    const bordeIzq: Pt[] = tramos.map(([f, c0, w]) => [CX + s * X(c0) - X(w), Y(f)])
    const bordeDer: Pt[] = [...tramos].reverse().map(([f, c0, w]) => [CX + s * X(c0) + X(w), Y(f)])
    partes.push({ id: `pierna${s}`, d: suave([...bordeIzq, ...bordeDer]) })
    // Pie
    const px = CX + s * X(centro * 0.85)
    partes.push({
      id: `pie${s}`,
      d: capsula(px - s * X(1.5), Y(0.984), px + s * X(6.5), Y(0.984), X(5.6), X(4.2)),
    })
  }

  const xGuia = CX + X(sh / 2 + armPromedio / Math.PI + 4)
  const guias: Guia[] = [
    { id: 'pecho', etiqueta: 'Pecho', cm: c.pechoCm, y: Y(0.27), x1: xGuia },
    { id: 'cintura', etiqueta: 'Cintura', cm: c.cinturaCm, y: Y(0.385), x1: xGuia },
    { id: 'cadera', etiqueta: 'Cadera', cm: c.caderaCm, y: Y(0.5), x1: xGuia },
  ]

  return { partes, guias, anchoCinturaPx: X(wa) }
}
