import {
  estacionEn,
  type Cuerpo3DDatos,
  type Estacion,
  type ParteCuerpo,
  type Sexo,
} from './modelo3d'

/**
 * Anatomía muscular como datos puros (sin three): cada pieza es un elipsoide o una cápsula con
 * posición, tamaño y dirección. Se coloca sobre el cuerpo "sin grasa" (músculo = medida − grasa).
 * Unidades en cm; Y arriba; la persona mira a +Z; su derecha está en −X.
 */
export type MaterialAnat =
  'rojo' | 'claro' | 'oscuro' | 'crema' | 'grasa' | 'ojo' | 'iris' | 'labio' | 'piel' | 'dedo'

type V3 = [number, number, number]

export interface PiezaAnatomica {
  id: string
  forma: 'elipsoide' | 'capsula' | 'caja'
  material: MaterialAnat
  pos: V3
  /** Elipsoide y caja: semiejes locales (x, y, z). Cápsula: [radio, longitud del tramo recto, radio]. */
  tam: V3
  /** Hacia dónde apunta el eje largo (local Y). Por defecto +Y. */
  eje?: V3
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const norm = (v: V3): V3 => {
  const l = Math.hypot(...v) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}
const punto = (e: Estacion): V3 => [e.cx, e.y, e.cz]
const frente = (e: Estacion, x: number) =>
  e.cz + e.rz * Math.sqrt(Math.max(0, 1 - ((x - e.cx) / e.rx) ** 2))
const espalda = (e: Estacion, x: number) =>
  e.cz - e.rz * Math.sqrt(Math.max(0, 1 - ((x - e.cx) / e.rx) ** 2))

export function construirAnatomia(c: Cuerpo3DDatos, sexo: Sexo): PiezaAnatomica[] {
  const H = c.alturaCm
  const f = (fr: number) => fr * H
  const mujer = sexo === 'mujer'
  const mus = mujer ? 0.82 : 1
  const out: PiezaAnatomica[] = []
  const add = (p: PiezaAnatomica) => out.push(p)

  const torso = c.partes.find((p) => p.zona === 'torso') as ParteCuerpo
  const T = (fr: number) => estacionEn(torso, f(fr))
  const parte = (zona: 'brazo' | 'pierna', s: -1 | 1) =>
    c.partes.find((p) => p.zona === zona && p.lado === s) as ParteCuerpo

  // ───────── Tronco ─────────
  for (const s of [-1, 1] as const) {
    const lado = s === -1 ? 'D' : 'I'

    // Pectoral mayor (con fibras que abren hacia el hombro)
    const ep = T(0.735)
    const xp = s * ep.rx * 0.46
    add({
      id: `pectoral${lado}`,
      forma: 'elipsoide',
      material: 'rojo',
      pos: [xp, f(0.735), frente(ep, xp) - 0.9],
      tam: [0.047 * H * mus, ep.rx * 0.52, 3.3 * mus],
      eje: [s, 0.3, 0],
    })

    // Recto abdominal: 4 bloques por lado separados por intersecciones tendinosas
    for (let k = 0; k < 4; k++) {
      const y = f(0.692 - k * 0.0315)
      const e = estacionEn(torso, y)
      add({
        id: `abdominal${lado}${k}`,
        forma: 'caja',
        material: 'rojo',
        pos: [s * 3.8, y, frente(e, 3.8) - 0.3],
        tam: [3.15 * (mujer ? 0.9 : 1), 2.25, 1.55 * (mujer ? 0.8 : 1)],
      })
    }

    // Oblicuo externo y serrato anterior
    const eo = T(0.62)
    add({
      id: `oblicuo${lado}`,
      forma: 'elipsoide',
      material: 'claro',
      pos: [s * eo.rx * 0.78, f(0.62), eo.cz + eo.rz * 0.42],
      tam: [3.1, 0.07 * H, 2.4],
      eje: [-s * 0.45, 1, 0],
    })
    for (let i = 0; i < 3; i++) {
      const y = f(0.71 - i * 0.026)
      const e = estacionEn(torso, y)
      add({
        id: `serrato${lado}${i}`,
        forma: 'elipsoide',
        material: 'claro',
        pos: [s * e.rx * 0.9, y, e.cz + e.rz * 0.3],
        tam: [1.1, 2.7, 1.5],
        eje: [s * 0.55, 1, 0],
      })
    }

    // Glúteo mayor y medio
    const eg = T(0.5)
    add({
      id: `gluteo${lado}`,
      forma: 'elipsoide',
      material: 'rojo',
      pos: [s * eg.rx * 0.48, f(0.495), espalda(eg, s * eg.rx * 0.48) + 1.6],
      tam: [eg.rx * 0.56, 0.046 * H, 4.8],
      eje: [s * 0.2, 1, 0],
    })
    add({
      id: `gluteoMedio${lado}`,
      forma: 'elipsoide',
      material: 'claro',
      pos: [s * eg.rx * 0.66, f(0.535), espalda(eg, s * eg.rx * 0.66) + 1.4],
      tam: [eg.rx * 0.34, 0.025 * H, 3.2],
    })

    // Espalda: dorsal ancho, erector de la columna, infraespinoso
    const el = T(0.66)
    add({
      id: `dorsal${lado}`,
      forma: 'elipsoide',
      material: 'rojo',
      pos: [s * el.rx * 0.55, f(0.655), espalda(el, s * el.rx * 0.55) + 1.4],
      tam: [el.rx * 0.45, 0.085 * H, 2.1],
      eje: [-s * 0.35, 1, 0],
    })
    add({
      id: `erector${lado}`,
      forma: 'elipsoide',
      material: 'oscuro',
      pos: [s * 2.8, f(0.6), espalda(T(0.6), s * 2.8) + 1],
      tam: [1.7, 0.085 * H, 1.5],
    })
    const ei = T(0.745)
    add({
      id: `infraespinoso${lado}`,
      forma: 'elipsoide',
      material: 'claro',
      pos: [s * ei.rx * 0.55, f(0.745), espalda(ei, s * ei.rx * 0.55) + 1.3],
      tam: [ei.rx * 0.3, 0.03 * H, 1.6],
      eje: [s * 0.3, 1, 0],
    })

    // Trapecio superior: pendiente del cuello al hombro
    add({
      id: `trapecioSup${lado}`,
      forma: 'elipsoide',
      material: 'claro',
      pos: [s * 9.5, f(0.822), 0.4],
      tam: [9.5, 2.9, 5.4],
      eje: [s * 0.2, 1, 0],
    })

    // Esternocleidomastoideo (cuello)
    add({
      id: `esternocleido${lado}`,
      forma: 'capsula',
      material: 'rojo',
      pos: [s * 3.6, f(0.865), 3.4],
      tam: [1.05, 0.05 * H, 1.05],
      eje: [s * 0.5, 1, -0.1],
    })
    // Masetero
    add({
      id: `masetero${lado}`,
      forma: 'elipsoide',
      material: 'rojo',
      pos: [s * c.cabeza.rx * 0.88, f(0.893), c.cabeza.z + 2.6],
      tam: [1.4, 3, 2],
    })
    // Orbicular de los ojos, globo ocular e iris
    add({
      id: `orbicular${lado}`,
      forma: 'elipsoide',
      material: 'claro',
      pos: [s * 3.1, f(0.926), c.cabeza.z + 8.6],
      tam: [2.1, 1.5, 0.9],
    })
    add({
      id: `ojo${lado}`,
      forma: 'elipsoide',
      material: 'ojo',
      pos: [s * 3.1, f(0.926), c.cabeza.z + 8.9],
      tam: [1.2, 0.95, 0.85],
    })
    add({
      id: `iris${lado}`,
      forma: 'elipsoide',
      material: 'iris',
      pos: [s * 3.1, f(0.926), c.cabeza.z + 9.6],
      tam: [0.55, 0.55, 0.3],
    })
    // Oreja
    add({
      id: `oreja${lado}`,
      forma: 'elipsoide',
      material: 'crema',
      pos: [s * (c.cabeza.rx + 0.2), f(0.915), c.cabeza.z - 0.5],
      tam: [0.9, 2.7, 1.5],
    })
  }

  // Trapecio (rombo central de la espalda) y frontal de la frente
  const et = T(0.77)
  add({
    id: 'trapecio',
    forma: 'elipsoide',
    material: 'claro',
    pos: [0, f(0.762), espalda(et, 0) + 1.1],
    tam: [et.rx * 0.56, 0.072 * H, 1.5],
  })
  add({
    id: 'frontal',
    forma: 'elipsoide',
    material: 'claro',
    pos: [0, f(0.952), c.cabeza.z + 7.2],
    tam: [4.6, 2.6, 1.2],
  })
  // Nariz, labios y tráquea
  add({
    id: 'nariz',
    forma: 'elipsoide',
    material: 'crema',
    pos: [0, f(0.909), c.cabeza.z + 9.7],
    tam: [1.1, 2.4, 1.9],
  })
  add({
    id: 'labios',
    forma: 'elipsoide',
    material: 'labio',
    pos: [0, f(0.888), c.cabeza.z + 8.1],
    tam: [2.3, 0.6, 1.1],
  })
  add({
    id: 'traquea',
    forma: 'capsula',
    material: 'crema',
    pos: [0, f(0.852), 3.9],
    tam: [0.95, 0.03 * H, 0.95],
  })
  // Abdomen bajo (transverso) y cresta clavicular
  const eb = T(0.545)
  add({
    id: 'abdomenBajo',
    forma: 'elipsoide',
    material: 'claro',
    pos: [0, f(0.535), frente(eb, 0) - 0.3],
    tam: [7.4, 0.036 * H, 1.8],
  })

  // Tejido graso de las mamas (en la mujer)
  if (mujer) {
    const em = T(0.712)
    for (const s of [-1, 1] as const) {
      const x = s * 8.6
      const z = frente(em, x)
      const lado = s === -1 ? 'D' : 'I'
      add({
        id: `mama${lado}`,
        forma: 'elipsoide',
        material: 'grasa',
        pos: [x, f(0.708), z + 0.3],
        tam: [6.9, 6.0, 4.4],
        eje: [-s * 0.15, 1, 0],
      })
      add({
        id: `pezon${lado}`,
        forma: 'elipsoide',
        material: 'labio',
        pos: [x, f(0.706), z + 4.5],
        tam: [1.6, 1.6, 0.7],
      })
    }
  }

  // ───────── Brazos y manos ─────────
  for (const s of [-1, 1] as const) {
    const lado = s === -1 ? 'D' : 'I'
    const brazo = parte('brazo', s)
    const A = (fr: number) => estacionEn(brazo, f(fr))
    const dirBrazo = norm(sub(punto(A(0.625)), punto(A(0.8))))
    const dirAnte = norm(sub(punto(A(0.47)), punto(A(0.62))))

    const ah = A(0.79)
    add({
      id: `deltoides${lado}`,
      forma: 'elipsoide',
      material: 'claro',
      pos: [ah.cx + s * 0.8, f(0.772), ah.cz],
      tam: [ah.rx * 1.12, 0.046 * H, ah.rz * 1.18],
      eje: [s * 0.22, 1, 0],
    })
    const ab = A(0.7)
    add({
      id: `biceps${lado}`,
      forma: 'elipsoide',
      material: 'rojo',
      pos: [ab.cx, ab.y, ab.cz + ab.rz * 0.5],
      tam: [ab.rx * 0.74, 0.06 * H, ab.rz * 0.7],
      eje: dirBrazo,
    })
    add({
      id: `triceps${lado}`,
      forma: 'elipsoide',
      material: 'oscuro',
      pos: [ab.cx, ab.y + 0.5, ab.cz - ab.rz * 0.5],
      tam: [ab.rx * 0.78, 0.062 * H, ab.rz * 0.66],
      eje: dirBrazo,
    })
    const af = A(0.565)
    add({
      id: `flexores${lado}`,
      forma: 'elipsoide',
      material: 'rojo',
      pos: [af.cx - s * af.rx * 0.3, af.y, af.cz + af.rz * 0.45],
      tam: [af.rx * 0.55, 0.062 * H, af.rz * 0.55],
      eje: dirAnte,
    })
    add({
      id: `extensores${lado}`,
      forma: 'elipsoide',
      material: 'claro',
      pos: [af.cx + s * af.rx * 0.35, af.y + 0.8, af.cz - af.rz * 0.3],
      tam: [af.rx * 0.5, 0.06 * H, af.rz * 0.55],
      eje: dirAnte,
    })

    // Mano: palma y cinco dedos separados (postura abierta)
    const muneca = punto(A(0.47))
    const palma: V3 = [
      muneca[0] + dirAnte[0] * 5,
      muneca[1] + dirAnte[1] * 5,
      muneca[2] + dirAnte[2] * 5,
    ]
    add({
      id: `palma${lado}`,
      forma: 'elipsoide',
      material: 'rojo',
      pos: palma,
      tam: [2.0, 5.4, 4.3],
      eje: dirAnte,
    })
    const base: V3 = [
      muneca[0] + dirAnte[0] * 9.4,
      muneca[1] + dirAnte[1] * 9.4,
      muneca[2] + dirAnte[2] * 9.4,
    ]
    // [z de la base, largo, abertura lateral]  (pulgar, índice, medio, anular, meñique)
    const dedos: Array<[number, number, number, number]> = [
      [3.9, 7.0, 0.95, 0.3],
      [2.2, 8.4, 0.38, 0],
      [0.4, 9.2, 0.1, 0],
      [-1.5, 8.6, -0.2, 0],
      [-3.1, 6.7, -0.5, 0],
    ]
    dedos.forEach(([dz, largo, splay, out], i) => {
      const d = norm([dirAnte[0] + s * out, dirAnte[1], dirAnte[2] + splay])
      const radio = i === 0 ? 1.1 : 0.9
      const tramo = largo - radio * 2
      add({
        id: `dedo${lado}${i}`,
        forma: 'capsula',
        material: 'dedo',
        pos: [
          base[0] + d[0] * (largo / 2),
          base[1] + d[1] * (largo / 2),
          base[2] + dz * 0.5 + d[2] * (largo / 2),
        ],
        tam: [radio, tramo, radio],
        eje: d,
      })
    })
  }

  // ───────── Piernas y pies ─────────
  for (const s of [-1, 1] as const) {
    const lado = s === -1 ? 'D' : 'I'
    const pierna = parte('pierna', s)
    const L = (fr: number) => estacionEn(pierna, f(fr))
    const dir = norm(sub(punto(L(0.285)), punto(L(0.5))))
    const dirP = norm(sub(punto(L(0.075)), punto(L(0.285))))

    const m = L(0.4)
    add({
      id: `rectoFemoral${lado}`,
      forma: 'elipsoide',
      material: 'claro',
      pos: [m.cx, f(0.4), m.cz + m.rz * 0.72],
      tam: [m.rx * 0.36, 0.117 * H, m.rz * 0.4],
      eje: dir,
    })
    add({
      id: `vastoLateral${lado}`,
      forma: 'elipsoide',
      material: 'rojo',
      pos: [m.cx + s * m.rx * 0.62, f(0.385), m.cz + m.rz * 0.34],
      tam: [m.rx * 0.46, 0.114 * H, m.rz * 0.5],
      eje: dir,
    })
    const mm = L(0.33)
    add({
      id: `vastoMedial${lado}`,
      forma: 'elipsoide',
      material: 'rojo',
      pos: [mm.cx - s * mm.rx * 0.5, f(0.325), mm.cz + mm.rz * 0.42],
      tam: [mm.rx * 0.36, 0.074 * H, mm.rz * 0.42],
      eje: dir,
    })
    add({
      id: `aductores${lado}`,
      forma: 'elipsoide',
      material: 'oscuro',
      pos: [m.cx - s * m.rx * 0.62, f(0.42), m.cz - m.rz * 0.05],
      tam: [m.rx * 0.34, 0.1 * H, m.rz * 0.5],
      eje: dir,
    })
    add({
      id: `isquiotibiales${lado}`,
      forma: 'elipsoide',
      material: 'oscuro',
      pos: [m.cx, f(0.41), m.cz - m.rz * 0.55],
      tam: [m.rx * 0.6, 0.11 * H, m.rz * 0.4],
      eje: dir,
    })
    const hip = L(0.5)
    const kn = L(0.29)
    add({
      id: `sartorio${lado}`,
      forma: 'capsula',
      material: 'claro',
      pos: [(hip.cx + s * hip.rx * 0.5 + kn.cx - s * kn.rx * 0.45) / 2, f(0.4), m.cz + m.rz * 0.8],
      tam: [1.05, 0.15 * H, 1.05],
      eje: [-s * 0.34, 1, 0],
    })

    // Rodilla: rótula y tendones en crema
    const rk = L(0.285)
    add({
      id: `rotula${lado}`,
      forma: 'elipsoide',
      material: 'crema',
      pos: [rk.cx, f(0.285), rk.cz + rk.rz * 0.92],
      tam: [3.6, 3.8, 1.7],
    })
    add({
      id: `tendonRotuliano${lado}`,
      forma: 'elipsoide',
      material: 'crema',
      pos: [rk.cx, f(0.245), rk.cz + rk.rz * 0.85],
      tam: [1.7, 3.6, 1],
    })

    // Pantorrilla: gemelos y tibial anterior; tendón de Aquiles
    const g = L(0.215)
    add({
      id: `gemeloMedial${lado}`,
      forma: 'elipsoide',
      material: 'rojo',
      pos: [g.cx - s * g.rx * 0.36, f(0.215), g.cz - g.rz * 0.42],
      tam: [g.rx * 0.62, 0.08 * H, g.rz * 0.6],
      eje: dirP,
    })
    add({
      id: `gemeloLateral${lado}`,
      forma: 'elipsoide',
      material: 'claro',
      pos: [g.cx + s * g.rx * 0.36, f(0.205), g.cz - g.rz * 0.4],
      tam: [g.rx * 0.5, 0.07 * H, g.rz * 0.5],
      eje: dirP,
    })
    const ti = L(0.19)
    add({
      id: `tibial${lado}`,
      forma: 'elipsoide',
      material: 'rojo',
      pos: [ti.cx + s * ti.rx * 0.28, f(0.19), ti.cz + ti.rz * 0.62],
      tam: [ti.rx * 0.28, 0.088 * H, ti.rz * 0.3],
      eje: dirP,
    })
    const to = L(0.09)
    add({
      id: `aquiles${lado}`,
      forma: 'elipsoide',
      material: 'crema',
      pos: [to.cx, f(0.09), to.cz - to.rz * 0.7],
      tam: [1.4, 0.05 * H, 1.1],
    })

    // Pie descalzo con dedos
    const pie = c.pies.find((p) => p.lado === s)!
    add({
      id: `pie${lado}`,
      forma: 'elipsoide',
      material: 'piel',
      pos: [pie.x, 3.1, pie.z],
      tam: [4.4, 11.6, 3.1],
      eje: [0, 0.04, 1],
    })
    for (let i = 0; i < 5; i++) {
      const largo = [3.3, 2.6, 2.4, 2.1, 1.7][i]
      add({
        id: `dedoPie${lado}${i}`,
        forma: 'capsula',
        material: 'dedo',
        pos: [pie.x - s * (2 - i * 1.15), 1.5, pie.z + 11 + largo / 2 - 0.5],
        tam: [i === 0 ? 1.1 : 0.85, largo, i === 0 ? 1.1 : 0.85],
        eje: [0, 0.08, 1],
      })
    }
  }

  return out
}

/**
 * Piezas que se funden con la superficie del cuerpo (músculos, tendones y labios). El resto
 * (ojos, dedos, pies, orejas, nariz, palmas, mamas) se dibuja como objeto aparte.
 */
export const esFusible = (p: PiezaAnatomica) =>
  ['rojo', 'claro', 'oscuro', 'crema', 'labio'].includes(p.material) &&
  !/^(palma|dedo|pie|oreja|nariz|mama|pezon)/.test(p.id)
