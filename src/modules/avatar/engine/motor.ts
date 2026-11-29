import type { RegionId } from '../data/regiones'
import { cortar, contornoCercano, type V3 } from './corte'

/** Metadatos de una región tal como los escribe tools/avatar/build-avatar.mjs en el GLB. */
export interface RegionGLB {
  id: RegionId
  centro: V3
  normal: V3
  radio: number
  perimetroBaseCm: number
  /** Prefijo de los morph targets: `${morph}_menos` y `${morph}_mas` */
  morph: string
  eje: 'v' | 'limb'
  p1?: V3
  p2?: V3
}

export interface DatosAvatar {
  sexo: 'hombre' | 'mujer'
  /** Altura del modelo base (m) */
  alturaM: number
  posBase: Float32Array
  indices: Uint32Array
  /** Deltas densos por morph (metros), mismo largo que posBase */
  morphs: Record<string, Float32Array>
  regiones: RegionGLB[]
}

export interface EntradaMotor {
  /** Valores medidos (cm) por región. Las que no aparezcan se dejan como el modelo base. */
  valoresCm: Partial<Record<RegionId, number>>
  imc?: number
  estaturaCm: number
}

export interface Contorno3D {
  puntos: V3[]
  perimetroCm: number
}

export interface SalidaMotor {
  /** Posiciones finales (metros, sin escalar por estatura) */
  pos: Float32Array
  /** Factor uniforme para que el modelo mida la estatura indicada */
  escala: number
  pesos: Record<string, number>
  contornos: Partial<Record<RegionId, Contorno3D>>
  /** Regiones cuyo valor no se pudo alcanzar con los morphs del modelo */
  fueraDeRango: RegionId[]
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/**
 * Deformación radial suave de una región: escala la sección alrededor de su eje por `f`. Se aplica después de los
 * morph targets y permite medidas muy fuera del rango de MakeHuman (p. ej. obesidad mórbida) sin límite práctico.
 */
interface Deformacion {
  centro: V3
  normal: V3
  /** Factor radial en el plano de la región (1 = sin cambio) */
  f: number
  /** Semialtura de influencia a lo largo del eje (m) */
  largo: number
  /** Radio máximo afectado (m); los puntos más lejanos (brazos pegados al tronco, otras piernas) no se tocan */
  radioMax: number
  /** Peso por vértice (0–1) para no mover partes ajenas, p. ej. los brazos al inflar el tronco */
  mascara?: Float32Array
}

/** Factor máximo de inflado/reducción de una región respecto al modelo con morphs. */
export const FACTOR_RADIAL_MAX = 4

/** Los morph targets de MakeHuman son lineales: se admite extrapolar hasta 1,6× sin deformaciones visibles. */
export const LIMITE_MORPH = 1.6

interface Subconjunto {
  verts: Int32Array
  tris: Uint32Array
  local: Float32Array
}
const cache = new WeakMap<DatosAvatar, Map<RegionId, Subconjunto>>()

/** Segmentos hombro→codo y codo→muñeca de ambos brazos, deducidos de los metadatos de las regiones. */
function huesosBrazo(d: DatosAvatar): Array<{ a: V3; b: V3 }> {
  const out: Array<{ a: V3; b: V3 }> = []
  for (const tipo of ['brazo', 'antebrazo'] as const) {
    for (const lado of ['Izq', 'Der'] as const) {
      const reg = d.regiones.find((q) => q.id === `${tipo}${lado}`)
      if (!reg?.p1 || !reg.p2) continue
      const largo =
        Math.hypot(reg.p2[0] - reg.p1[0], reg.p2[1] - reg.p1[1], reg.p2[2] - reg.p1[2]) / 0.44
      const u = reg.normal
      const t0 = tipo === 'brazo' ? 0.5 : 0.28 // posición del centro dentro del hueso
      const a: V3 = [
        reg.centro[0] - u[0] * largo * t0,
        reg.centro[1] - u[1] * largo * t0,
        reg.centro[2] - u[2] * largo * t0,
      ]
      out.push({ a, b: [a[0] + u[0] * largo, a[1] + u[1] * largo, a[2] + u[2] * largo] })
    }
  }
  return out
}

const distHueso = (px: number, py: number, pz: number, a: V3, b: V3) => {
  const abx = b[0] - a[0]
  const aby = b[1] - a[1]
  const abz = b[2] - a[2]
  const t = clamp(
    ((px - a[0]) * abx + (py - a[1]) * aby + (pz - a[2]) * abz) /
      (abx * abx + aby * aby + abz * abz || 1),
    0,
    1,
  )
  return Math.hypot(px - a[0] - abx * t, py - a[1] - aby * t, pz - a[2] - abz * t)
}

/**
 * Por vértice (malla BASE, donde las partes están separadas): 0 dentro de un brazo, 1 lejos de ellos, con transición
 * suave. Evita que el inflado del tronco arrastre los brazos pegados a él.
 */
const mascarasBrazo = new WeakMap<DatosAvatar, Float32Array>()
function mascaraSinBrazos(d: DatosAvatar): Float32Array {
  const hit = mascarasBrazo.get(d)
  if (hit) return hit
  const huesos = huesosBrazo(d)
  const n = d.posBase.length / 3
  const m = new Float32Array(n).fill(1)
  for (let i = 0; i < n; i++) {
    let dm = Infinity
    for (const h of huesos)
      dm = Math.min(
        dm,
        distHueso(d.posBase[i * 3], d.posBase[i * 3 + 1], d.posBase[i * 3 + 2], h.a, h.b),
      )
    const t = clamp((dm - 0.06) / 0.05, 0, 1)
    m[i] = t * t * (3 - 2 * t)
  }
  mascarasBrazo.set(d, m)
  return m
}

/**
 * Triángulos que pertenecen a la región, no a una parte vecina. Cuando el cuerpo se infla (obesidad severa), los
 * brazos tocan el tórax y los muslos se tocan entre sí: el corte uniría los contornos y mediría de más. Se decide
 * con la malla BASE, así que el criterio no cambia al deformarla.
 */
function filtroPropio(d: DatosAvatar, r: RegionGLB) {
  const esTronco = r.eje === 'v' && r.id !== 'hombros' && r.id !== 'cuello'
  const esPierna = r.id.startsWith('muslo') || r.id.startsWith('pantorrilla')
  const lado = r.id.endsWith('Izq') ? 1 : r.id.endsWith('Der') ? -1 : 0
  const libre = esTronco ? mascaraSinBrazos(d) : null
  return (a: number, b: number, c: number) => {
    if (esPierna && lado)
      return ((d.posBase[a * 3] + d.posBase[b * 3] + d.posBase[c * 3]) / 3) * lado >= -0.01
    if (libre) return libre[a] + libre[b] + libre[c] > 1.5
    return true
  }
}

/** Triángulos cercanos a la región (se calcula una vez por modelo y región). */
function subconjunto(d: DatosAvatar, r: RegionGLB): Subconjunto {
  let porRegion = cache.get(d)
  if (!porRegion) cache.set(d, (porRegion = new Map()))
  const hit = porRegion.get(r.id)
  if (hit) return hit
  const lim = r.radio * 2.4
  const dentro = (i: number) =>
    Math.hypot(
      d.posBase[i * 3] - r.centro[0],
      d.posBase[i * 3 + 1] - r.centro[1],
      d.posBase[i * 3 + 2] - r.centro[2],
    ) < lim
  const propio = filtroPropio(d, r)
  const mapa = new Map<number, number>()
  const verts: number[] = []
  const tris: number[] = []
  for (let t = 0; t < d.indices.length; t += 3) {
    const a = d.indices[t]
    const b = d.indices[t + 1]
    const c = d.indices[t + 2]
    if (!dentro(a) && !dentro(b) && !dentro(c)) continue
    if (!propio(a, b, c)) continue
    for (const v of [a, b, c]) {
      if (!mapa.has(v)) {
        mapa.set(v, verts.length)
        verts.push(v)
      }
      tris.push(mapa.get(v)!)
    }
  }
  const s = {
    verts: Int32Array.from(verts),
    tris: Uint32Array.from(tris),
    local: new Float32Array(verts.length * 3),
  }
  porRegion.set(r.id, s)
  return s
}

/** Aplica las deformaciones radiales (en orden) a un punto ya deformado por los morph targets. */
function deformar(p: V3, defs: Deformacion[], v: number, base: V3): V3 {
  let [x, y, z] = p
  for (const df of defs) {
    if (Math.abs(df.f - 1) < 1e-4) continue
    // cuanto mayor es el inflado, más ancha la banda de transición (evita escalones tipo acordeón)
    const largo = df.largo * Math.min(2.5, 1 + 0.6 * Math.abs(df.f - 1))

    // Los PESOS salen de la posición base del vértice (estable): así dos deformaciones vecinas no se
    // «pelean» por los mismos vértices (p. ej. los muslos al inflarse). El DESPLAZAMIENTO sí usa la posición actual.
    const bx = base[0] - df.centro[0]
    const by = base[1] - df.centro[1]
    const bz = base[2] - df.centro[2]
    const bax = bx * df.normal[0] + by * df.normal[1] + bz * df.normal[2]
    if (Math.abs(bax) >= largo) continue
    const brr = Math.hypot(
      bx - bax * df.normal[0],
      by - bax * df.normal[1],
      bz - bax * df.normal[2],
    )
    const wr =
      brr <= df.radioMax * 0.85
        ? 1
        : brr >= df.radioMax * 1.2
          ? 0
          : 0.5 * (1 + Math.cos((Math.PI * (brr - df.radioMax * 0.85)) / (df.radioMax * 0.35)))
    const w = 0.5 * (1 + Math.cos((Math.PI * bax) / largo)) * wr * (df.mascara ? df.mascara[v] : 1)
    if (w <= 0) continue

    const dx = x - df.centro[0]
    const dy = y - df.centro[1]
    const dz = z - df.centro[2]
    const ax = dx * df.normal[0] + dy * df.normal[1] + dz * df.normal[2]
    const k = 1 + (df.f - 1) * w
    x = df.centro[0] + ax * df.normal[0] + (dx - ax * df.normal[0]) * k
    y = df.centro[1] + ax * df.normal[1] + (dy - ax * df.normal[1]) * k
    z = df.centro[2] + ax * df.normal[2] + (dz - ax * df.normal[2]) * k
  }
  return [x, y, z]
}

function activos(d: DatosAvatar, pesos: Record<string, number>) {
  return Object.entries(pesos)
    .filter(([n, w]) => w > 1e-6 && d.morphs[n])
    .map(([n, w]) => [d.morphs[n], w] as const)
}

/** Contorno de la región sobre la malla deformada con `pesos` (unidades del modelo, sin escalar). */
function contornoRegion(
  d: DatosAvatar,
  r: RegionGLB,
  pesos: Record<string, number>,
  defs: Deformacion[] = [],
) {
  const s = subconjunto(d, r)
  const act = activos(d, pesos)
  for (let k = 0; k < s.verts.length; k++) {
    const v = s.verts[k] * 3
    let x = d.posBase[v]
    let y = d.posBase[v + 1]
    let z = d.posBase[v + 2]
    for (const [m, w] of act) {
      x += m[v] * w
      y += m[v + 1] * w
      z += m[v + 2] * w
    }
    if (defs.length)
      [x, y, z] = deformar([x, y, z], defs, s.verts[k], [
        d.posBase[v],
        d.posBase[v + 1],
        d.posBase[v + 2],
      ])
    s.local[k * 3] = x
    s.local[k * 3 + 1] = y
    s.local[k * 3 + 2] = z
  }
  const cs = cortar(
    s.local,
    s.tris,
    { c: r.centro, n: r.normal },
    { centro: r.centro, radio: r.radio * 1.8 },
  )
  return contornoCercano(cs, r.centro)
}

/** Resuelve los morphs para que cada región medida alcance su valor, y devuelve la malla resultante. */
export function resolverAvatar(d: DatosAvatar, e: EntradaMotor): SalidaMotor {
  const escala = e.estaturaCm / 100 / d.alturaM
  const pesos: Record<string, number> = {}

  // Forma general según el IMC (musculatura neutra: no se exagera)
  const imc = e.imc ?? 22
  // (el morph de peso se extrapola hasta 2,2× para IMC muy altos; la medida exacta la fijan las regiones)
  if (imc >= 22) pesos.peso_mas = clamp((imc - 22) / 9, 0, 2.2)
  else pesos.peso_menos = clamp((22 - imc) / 5, 0, 1)

  const medir = (r: RegionGLB) => {
    const c = contornoRegion(d, r, pesos)
    return c ? c.perimetro * 100 * escala : NaN
  }
  const fijar = (r: RegionGLB, w: number) => {
    pesos[`${r.morph}_mas`] = w > 0 ? w : 0
    pesos[`${r.morph}_menos`] = w < 0 ? -w : 0
  }

  const objetivos = d.regiones.filter((r) => Number.isFinite(e.valoresCm[r.id]))
  const fuera = new Set<RegionId>()
  for (let pasada = 0; pasada < 2; pasada++) {
    for (const r of objetivos) {
      const T = e.valoresCm[r.id] as number
      fijar(r, 0)
      const c0 = medir(r)
      if (!Number.isFinite(c0)) continue
      if (Math.abs(T - c0) < 0.05) continue
      const dir = T > c0 ? 1 : -1
      fijar(r, dir)
      const c1 = medir(r)
      const pendiente = (c1 - c0) / dir
      if (!Number.isFinite(c1) || Math.abs(pendiente) < 0.05 || pendiente * (T - c0) * dir < 0) {
        fijar(r, 0)
        continue
      }
      let w = clamp((T - c0) / pendiente, -LIMITE_MORPH, LIMITE_MORPH)
      fijar(r, w)
      let cw = medir(r)
      for (
        let it = 0;
        it < 2 && Number.isFinite(cw) && Math.abs(T - cw) > 0.1 && Math.abs(w) < 1;
        it++
      ) {
        const s = Math.abs(w) > 1e-6 ? (cw - c0) / w : pendiente
        w = clamp(w + (T - cw) / (Math.abs(s) > 1e-6 ? s : pendiente), -LIMITE_MORPH, LIMITE_MORPH)
        fijar(r, w)
        cw = medir(r)
      }
    }
  }

  // Lo que los morphs no alcanzan (cualquier medida, también la de una obesidad severa) se completa con una
  // deformación radial suave por región. Varias pasadas, porque regiones vecinas (cintura/abdomen) se influyen.
  const defs: Deformacion[] = d.regiones.map((r) => ({
    centro: r.centro,
    normal: r.normal,
    f: 1,
    largo: r.eje === 'v' ? 0.075 : 0.1,
    radioMax: r.radio * 0.62,
    // el inflado del tronco no mueve los brazos (hombros sí: ahí el brazo forma parte del contorno)
    mascara:
      r.eje === 'v' && r.id !== 'hombros' && r.id !== 'cuello' ? mascaraSinBrazos(d) : undefined,
  }))
  const defDe = new Map(d.regiones.map((r, i) => [r.id, defs[i]]))
  const medirConDefs = (r: RegionGLB) => {
    const c = contornoRegion(d, r, pesos, defs)
    return c ? c.perimetro * 100 * escala : NaN
  }
  for (let pasada = 0; pasada < 6; pasada++) {
    for (const r of objetivos) {
      const T = e.valoresCm[r.id] as number
      const c = medirConDefs(r)
      if (!Number.isFinite(c) || Math.abs(T - c) < 0.12) continue
      const df = defDe.get(r.id)!
      df.f = clamp(df.f * (T / c), 1 / FACTOR_RADIAL_MAX, FACTOR_RADIAL_MAX)
    }
  }
  for (const r of objetivos) {
    const c = medirConDefs(r)
    if (!Number.isFinite(c) || Math.abs((e.valoresCm[r.id] as number) - c) > 1.2) fuera.add(r.id)
  }

  // Malla final
  const pos = new Float32Array(d.posBase)
  for (const [m, w] of activos(d, pesos)) for (let i = 0; i < pos.length; i++) pos[i] += m[i] * w
  if (defs.some((x) => Math.abs(x.f - 1) > 1e-4)) {
    for (let v = 0; v < pos.length; v += 3) {
      const q = deformar([pos[v], pos[v + 1], pos[v + 2]], defs, v / 3, [
        d.posBase[v],
        d.posBase[v + 1],
        d.posBase[v + 2],
      ])
      pos[v] = q[0]
      pos[v + 1] = q[1]
      pos[v + 2] = q[2]
    }
  }

  const contornos: SalidaMotor['contornos'] = {}
  for (const r of d.regiones) {
    const c = contornoRegion(d, r, pesos, defs)
    if (c) contornos[r.id] = { puntos: c.puntos, perimetroCm: c.perimetro * 100 * escala }
  }
  return { pos, escala, pesos, contornos, fueraDeRango: [...fuera] }
}
