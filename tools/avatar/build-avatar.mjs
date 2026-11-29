/**
 * Construye avatar-hombre.glb / avatar-mujer.glb a partir de recursos CC0 de MakeHuman.
 *   node build-avatar.mjs [hombre|mujer ...]
 * Requisitos: ./descargar.sh y `python texturas.py` ya ejecutados.
 * Resultado: public/models/avatar-<sexo>.glb  (malla + morph targets + materiales PBR + texturas)
 *
 * Unidades de origen: decímetros (1 unidad = 10 cm). Se exporta en metros, y=0 en el suelo.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GlbBuilder } from './lib-glb.mjs'
import { leerObj, leerTarget } from './lib-obj.mjs'
import { cortar, contornoCercano } from '../../src/modules/avatar/engine/corte.ts'

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const CACHE = path.join(AQUI, 'cache')
const SALIDA = path.join(AQUI, '..', '..', 'public', 'models')
fs.mkdirSync(SALIDA, { recursive: true })

const sexos = process.argv.slice(2).length ? process.argv.slice(2) : ['hombre', 'mujer']
const GEN = { hombre: 'male', mujer: 'female' }
const RAZAS = ['caucasian', 'asian', 'african']
const M = 0.1 // dm → m

const base = leerObj(path.join(CACHE, 'base.obj'))
const NV = base.v.length
const target = (nombre) => leerTarget(path.join(CACHE, 'targets', `${nombre}.target`))

/** Morphs de medidas: nombre → [archivo decr, archivo incr] */
const MORPHS_MEDIDA = {
  cuello: ['measure-neck-circ-decr', 'measure-neck-circ-incr'],
  hombros: ['measure-shoulder-dist-decr', 'measure-shoulder-dist-incr'],
  pecho: ['measure-bust-circ-decr', 'measure-bust-circ-incr'],
  cintura: ['measure-waist-circ-decr', 'measure-waist-circ-incr'],
  abdomen: ['stomach-pregnant-decr', 'stomach-pregnant-incr'],
  cadera: ['measure-hips-circ-decr', 'measure-hips-circ-incr'],
  brazoDer: ['r-upperarm-fat-decr', 'r-upperarm-fat-incr'],
  brazoIzq: ['l-upperarm-fat-decr', 'l-upperarm-fat-incr'],
  antebrazoDer: ['r-lowerarm-fat-decr', 'r-lowerarm-fat-incr'],
  antebrazoIzq: ['l-lowerarm-fat-decr', 'l-lowerarm-fat-incr'],
  musloDer: ['r-upperleg-fat-decr', 'r-upperleg-fat-incr'],
  musloIzq: ['l-upperleg-fat-decr', 'l-upperleg-fat-incr'],
  pantorrillaDer: ['r-lowerleg-fat-decr', 'r-lowerleg-fat-incr'],
  pantorrillaIzq: ['l-lowerleg-fat-decr', 'l-lowerleg-fat-incr'],
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1))
const lerp = (a, b, t) => add(a, mul(sub(b, a), t))

function construir(sexo) {
  const g = GEN[sexo]
  // ── 1. Estado macro (sexo, adulto joven, musculatura y peso medios)
  const P = new Float64Array(NV * 3)
  base.v.forEach((p, i) => P.set(p, i * 3))
  const aplicar = (t, k = 1) =>
    t.idx.forEach((i, j) => {
      P[i * 3] += k * t.d[j * 3]
      P[i * 3 + 1] += k * t.d[j * 3 + 1]
      P[i * 3 + 2] += k * t.d[j * 3 + 2]
    })
  for (const r of RAZAS) aplicar(target(`${r}-${g}-young`), 1 / 3)
  aplicar(target(`universal-${g}-young-averagemuscle-averageweight`))

  // ── 2. Vértices del cuerpo, con las costuras de UV duplicadas
  const caras = base.grupos.get('body')
  const mapa = new Map()
  const origDe = []
  const uvs = []
  const tris = []
  const centroides = []
  const nuevoIdx = (v, t) => {
    const k = `${v}/${t}`
    let i = mapa.get(k)
    if (i === undefined) {
      i = origDe.length
      mapa.set(k, i)
      origDe.push(v)
      uvs.push(base.vt[t][0], base.vt[t][1])
    }
    return i
  }
  for (const c of caras) {
    for (let k = 1; k < c.v.length - 1; k++) {
      const tri = [0, k, k + 1].map((q) => nuevoIdx(c.v[q], c.t[q]))
      tris.push(...tri)
    }
  }
  const NN = origDe.length
  const nuevosDe = new Map()
  origDe.forEach((o, i) => nuevosDe.set(o, [...(nuevosDe.get(o) ?? []), i]))

  const posDm = new Float32Array(NN * 3)
  origDe.forEach((o, i) => {
    posDm[i * 3] = P[o * 3]
    posDm[i * 3 + 1] = P[o * 3 + 1]
    posDm[i * 3 + 2] = P[o * 3 + 2]
  })
  let minY = Infinity
  let maxY = -Infinity
  for (let i = 0; i < NN; i++) {
    minY = Math.min(minY, posDm[i * 3 + 1])
    maxY = Math.max(maxY, posDm[i * 3 + 1])
  }
  const alturaM = (maxY - minY) * M

  // ── 3. Puntos de referencia (articulaciones) en el estado macro
  const joint = (n) => {
    const s = new Set()
    base.grupos.get(n).forEach((c) => c.v.forEach((i) => s.add(i)))
    const c = [0, 0, 0]
    s.forEach((i) => {
      c[0] += P[i * 3] / s.size
      c[1] += P[i * 3 + 1] / s.size
      c[2] += P[i * 3 + 2] / s.size
    })
    return c
  }
  const J = {
    neck: joint('joint-neck'),
    jaw: joint('joint-jaw'),
    pelvis: joint('joint-pelvis'),
    spine1: joint('joint-spine-1'),
    lSh: joint('joint-l-shoulder'),
    rSh: joint('joint-r-shoulder'),
    lEl: joint('joint-l-elbow'),
    rEl: joint('joint-r-elbow'),
    lWr: joint('joint-l-hand'),
    rWr: joint('joint-r-hand'),
    lHip: joint('joint-l-upper-leg'),
    rHip: joint('joint-r-upper-leg'),
    lKn: joint('joint-l-knee'),
    rKn: joint('joint-r-knee'),
    lAn: joint('joint-l-ankle'),
    rAn: joint('joint-r-ankle'),
  }

  const corte = (c, n, radio) => {
    const cs = cortar(posDm, tris, { c, n }, { centro: c, radio })
    return contornoCercano(cs, c)
  }
  const barrido = (y0, y1, radio, modo, z = 0.15) => {
    let mejor = null
    for (let y = y0; y <= y1; y += 0.04) {
      const c = corte([0, y, z], [0, 1, 0], radio)
      if (process.env.DEBUG)
        console.log('   barrido', modo, y.toFixed(2), c ? (c.perimetro * 10).toFixed(1) : 'null')
      if (!c) continue
      if (
        !mejor ||
        (modo === 'min' ? c.perimetro < mejor.perimetro : c.perimetro > mejor.perimetro)
      )
        mejor = { y, c }
    }
    return mejor
  }

  // ── 4. Regiones de medición
  const regiones = []
  const reg = (id, plano, radio, morph, extra = {}) => {
    const c = corte(plano.c, plano.n, radio)
    if (!c) throw new Error(`Región sin contorno: ${id} (${sexo})`)
    regiones.push({
      id,
      centro: c.centro.map((x, i) => +((i === 1 ? x - minY : x) * M).toFixed(5)),
      normal: plano.n.map((x) => +x.toFixed(5)),
      radio: +(radio * M).toFixed(4),
      perimetroBaseCm: +(c.perimetro * M * 100).toFixed(2),
      morph,
      ...extra,
    })
  }
  const vertical = [0, 1, 0]
  const cuello = barrido(J.neck[1], J.jaw[1] - 0.1, 1.6, 'min', J.neck[2])
  const cintura = barrido(1.8, 3.3, 4, 'min')
  // El pecho se mide a la altura de las tetillas (no más arriba: en la axila el torso se une a los brazos)
  const pecho = { y: J.spine1[1] - 0.1 }
  // La cadera, en la máxima protuberancia glútea (por encima de la entrepierna)
  const cadera = barrido(J.pelvis[1] - 0.4, J.pelvis[1] + 0.2, 4.5, 'max')
  const yHombro = J.lSh[1] - 0.2

  reg('cuello', { c: [0, cuello.y, cuello.c.centro[2]], n: vertical }, 1.6, 'cuello', { eje: 'v' })
  reg('hombros', { c: [0, yHombro, 0.15], n: vertical }, 6, 'hombros', { eje: 'v' })
  reg('pecho', { c: [0, pecho.y, 0.15], n: vertical }, 4, 'pecho', { eje: 'v' })
  reg('abdomen', { c: [0, cintura.y - 0.35, 0.15], n: vertical }, 4, 'abdomen', { eje: 'v' })
  reg('cintura', { c: [0, cintura.y, 0.15], n: vertical }, 4, 'cintura', { eje: 'v' })
  reg('cadera', { c: [0, cadera.y, 0.15], n: vertical }, 4.5, 'cadera', { eje: 'v' })

  const miembro = (id, lado, a, b, t, radio, morph) => {
    const eje = norm(sub(b, a))
    reg(id + lado, { c: lerp(a, b, t), n: eje }, radio, id + lado, {
      eje: 'limb',
      morph: morph + lado,
      p1: lerp(a, b, Math.max(0, t - 0.22)).map(
        (x, i) => +((i === 1 ? x - minY : x) * M).toFixed(5),
      ),
      p2: lerp(a, b, Math.min(1, t + 0.22)).map(
        (x, i) => +((i === 1 ? x - minY : x) * M).toFixed(5),
      ),
    })
  }
  for (const [lado, sh, el, wr, hip, kn, an] of [
    ['Izq', J.lSh, J.lEl, J.lWr, J.lHip, J.lKn, J.lAn],
    ['Der', J.rSh, J.rEl, J.rWr, J.rHip, J.rKn, J.rAn],
  ]) {
    miembro('brazo', lado, sh, el, 0.5, 1.2, 'brazo')
    miembro('antebrazo', lado, el, wr, 0.28, 1.0, 'antebrazo')
    miembro('muslo', lado, hip, kn, 0.5, 1.6, 'muslo')
    miembro('pantorrilla', lado, kn, an, 0.33, 1.1, 'pantorrilla')
  }
  // normaliza el campo morph (los de tronco usan su id)
  for (const r of regiones) r.morph = r.morph ?? r.id

  // ── 5. Ropa interior deportiva: prenda aparte, recortada con planos horizontales exactos.
  // Cada vértice de la prenda es una combinación baricéntrica de los 3 vértices del triángulo de piel del que
  // sale, así sigue al cuerpo cuando se aplican los morph targets (sin duplicar datos de morphs).
  const segDist = (p, a, b) => {
    const ab = sub(b, a)
    const t = Math.max(
      0,
      Math.min(
        1,
        (sub(p, a)[0] * ab[0] + sub(p, a)[1] * ab[1] + sub(p, a)[2] * ab[2]) /
          (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1),
      ),
    )
    return Math.hypot(...sub(p, add(a, mul(ab, t))))
  }
  const fueraDeBrazos = (c) =>
    [
      [J.lSh, J.lEl],
      [J.lEl, J.lWr],
      [J.rSh, J.rEl],
      [J.rEl, J.rWr],
    ].every(([a, b]) => segDist(c, a, b) > 0.7)
  const yCad = J.lHip[1]
  const prendas = [
    {
      yArriba: J.pelvis[1] + 0.55,
      yAbajo: yCad - 0.42 * (yCad - J.lKn[1]),
      filtro: (c) => Math.abs(c[0]) < 3.2 && fueraDeBrazos(c),
    },
  ]
  if (sexo === 'mujer')
    prendas.push({
      yArriba: pecho.y + 0.5,
      yAbajo: pecho.y - 0.95,
      filtro: (c) => fueraDeBrazos(c),
    })

  const prenda = { idx: [], pos: [], enlace: [], pesos: [], tris: [] }
  const claveV = new Map()
  const vertPrenda = (i0, i1, i2, w0, w1, w2) => {
    const k = `${i0}|${i1}|${i2}|${w0.toFixed(4)}|${w1.toFixed(4)}|${w2.toFixed(4)}`
    let n = claveV.get(k)
    if (n === undefined) {
      n = prenda.pos.length / 3
      claveV.set(k, n)
      prenda.enlace.push(i0, i1, i2)
      prenda.pesos.push(w0, w1, w2)
      const p = [0, 1, 2].map(
        (q) => w0 * posDm[i0 * 3 + q] + w1 * posDm[i1 * 3 + q] + w2 * posDm[i2 * 3 + q],
      )
      prenda.pos.push(...p)
    }
    return n
  }
  const yDe = (v) =>
    v.w[0] * posDm[v.i[0] * 3 + 1] + v.w[1] * posDm[v.i[1] * 3 + 1] + v.w[2] * posDm[v.i[2] * 3 + 1]
  const recortar = (poli, plano, mayor) => {
    const out = []
    for (let k = 0; k < poli.length; k++) {
      const p = poli[k]
      const q = poli[(k + 1) % poli.length]
      const dp = (yDe(p) - plano) * (mayor ? 1 : -1)
      const dq = (yDe(q) - plano) * (mayor ? 1 : -1)
      if (dp >= 0) out.push(p)
      if (dp >= 0 !== dq >= 0) {
        const t = dp / (dp - dq)
        out.push({ i: p.i, w: p.w.map((x, m) => x + (q.w[m] - x) * t) })
      }
    }
    return out
  }
  for (const pr of prendas) {
    for (let t = 0; t < tris.length; t += 3) {
      const ids = [tris[t], tris[t + 1], tris[t + 2]]
      const ys = ids.map((i) => posDm[i * 3 + 1])
      if (Math.max(...ys) < pr.yAbajo || Math.min(...ys) > pr.yArriba) continue
      const c = [0, 1, 2].map(
        (q) => (posDm[ids[0] * 3 + q] + posDm[ids[1] * 3 + q] + posDm[ids[2] * 3 + q]) / 3,
      )
      // los TRES vértices deben cumplir el filtro: un triángulo a caballo entre tronco y brazo se estiraría al deformar
      if (
        !pr.filtro(c) ||
        !ids.every((i) => pr.filtro([posDm[i * 3], posDm[i * 3 + 1], posDm[i * 3 + 2]]))
      )
        continue
      let poli = [
        { i: ids, w: [1, 0, 0] },
        { i: ids, w: [0, 1, 0] },
        { i: ids, w: [0, 0, 1] },
      ]
      poli = recortar(poli, pr.yAbajo, true)
      if (poli.length >= 3) poli = recortar(poli, pr.yArriba, false)
      if (poli.length < 3) continue
      const vs = poli.map((v) => vertPrenda(v.i[0], v.i[1], v.i[2], v.w[0], v.w[1], v.w[2]))
      for (let k = 1; k < vs.length - 1; k++) prenda.tris.push(vs[0], vs[k], vs[k + 1])
    }
  }

  // ── 6. Morph targets dispersos (en metros)
  const targets = []
  const nombresTarget = []
  const aSparse = (nombre, t) => {
    const mapaIdx = new Map()
    t.idx.forEach((o, j) => {
      for (const n of nuevosDe.get(o) ?? [])
        mapaIdx.set(n, [t.d[j * 3] * M, t.d[j * 3 + 1] * M, t.d[j * 3 + 2] * M])
    })
    const orden = [...mapaIdx.keys()].sort((x, y) => x - y)
    const indices = new Uint32Array(orden)
    const valores = new Float32Array(orden.length * 3)
    orden.forEach((n, k) => valores.set(mapaIdx.get(n), k * 3))
    targets.push({ indices, valores })
    nombresTarget.push(nombre)
  }
  const macro = (n) => target(`universal-${g}-young-${n}`)
  aSparse('peso_menos', macro('averagemuscle-minweight'))
  aSparse('peso_mas', macro('averagemuscle-maxweight'))
  aSparse('musculo_menos', macro('minmuscle-averageweight'))
  aSparse('musculo_mas', macro('maxmuscle-averageweight'))
  for (const [nombre, [decr, incr]] of Object.entries(MORPHS_MEDIDA)) {
    aSparse(`${nombre}_menos`, target(decr))
    aSparse(`${nombre}_mas`, target(incr))
  }

  // ── 7. Ojos: proxy de MakeHuman enlazado a la malla (coordenadas baricéntricas + offset)
  const ojoObj = leerObj(path.join(CACHE, 'eyes', 'high-poly.obj'))
  const clo = fs.readFileSync(path.join(CACHE, 'eyes', 'high-poly.mhclo'), 'utf8').split('\n')
  const esc = {}
  for (const l of clo) {
    const m = l.match(/^([xyz])_scale (\d+) (\d+) ([\d.]+)/)
    if (m)
      esc[m[1]] =
        Math.abs(
          P[+m[2] * 3 + (m[1] === 'x' ? 0 : m[1] === 'y' ? 1 : 2)] -
            P[+m[3] * 3 + (m[1] === 'x' ? 0 : m[1] === 'y' ? 1 : 2)],
        ) / +m[4]
  }
  const ini = clo.findIndex((l) => l.startsWith('verts')) + 1
  const ojoPos = []
  for (let i = ini; i < ini + ojoObj.v.length; i++) {
    const q = clo[i].trim().split(/\s+/).map(Number)
    const [v0, v1, v2, w0, w1, w2, ox, oy, oz] = q
    const p = [0, 1, 2].map((k) => w0 * P[v0 * 3 + k] + w1 * P[v1 * 3 + k] + w2 * P[v2 * 3 + k])
    ojoPos.push([p[0] + ox * esc.x, p[1] + oy * esc.y, p[2] + oz * esc.z])
  }
  const mapaO = new Map()
  const ojoOrig = []
  const ojoUv = []
  const ojoTris = []
  const caraOjo = [...ojoObj.grupos.values()].flat()
  const nIdx = (v, t) => {
    const k = `${v}/${t}`
    let i = mapaO.get(k)
    if (i === undefined) {
      i = ojoOrig.length
      mapaO.set(k, i)
      ojoOrig.push(v)
      ojoUv.push(ojoObj.vt[t][0], ojoObj.vt[t][1])
    }
    return i
  }
  for (const c of caraOjo)
    for (let k = 1; k < c.v.length - 1; k++)
      ojoTris.push(...[0, k, k + 1].map((q) => nIdx(c.v[q], c.t[q])))

  return {
    posDm,
    tris,
    uvs,
    prenda,
    targets,
    nombresTarget,
    regiones,
    minY,
    alturaM,
    ojoPos,
    ojoOrig,
    ojoUv,
    ojoTris,
    NN,
    J,
  }
}

function normales(pos, idx) {
  const n = new Float32Array(pos.length)
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]]
    const e1 = [0, 1, 2].map((k) => pos[b * 3 + k] - pos[a * 3 + k])
    const e2 = [0, 1, 2].map((k) => pos[c * 3 + k] - pos[a * 3 + k])
    const f = [
      e1[1] * e2[2] - e1[2] * e2[1],
      e1[2] * e2[0] - e1[0] * e2[2],
      e1[0] * e2[1] - e1[1] * e2[0],
    ]
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) n[i * 3 + k] += f[k]
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1
    n[i] /= l
    n[i + 1] /= l
    n[i + 2] /= l
  }
  return n
}

for (const sexo of sexos) {
  const d = construir(sexo)
  const glb = new GlbBuilder()
  const aM = (arr, yMin) => {
    const o = new Float32Array(arr.length)
    for (let i = 0; i < arr.length; i += 3) {
      o[i] = arr[i] * M
      o[i + 1] = (arr[i + 1] - yMin) * M
      o[i + 2] = arr[i + 2] * M
    }
    return o
  }

  const posM = aM(d.posDm, d.minY)
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < posM.length; i += 3)
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], posM[i + k])
      max[k] = Math.max(max[k], posM[i + k])
    }
  const aPos = glb.accessor(posM, 'VEC3', { target: 34962, min, max })
  const aNor = glb.accessor(normales(posM, d.tris), 'VEC3', { target: 34962 })
  const aUv = glb.accessor(new Float32Array(d.uvs), 'VEC2', { target: 34962 })
  const aIdxPiel = glb.accessor(new Uint32Array(d.tris), 'SCALAR', { target: 34963 })
  const aTargets = d.targets.map((t) => glb.sparseVec3(d.NN, t.indices, t.valores))

  const tAlbedo = glb.image(
    fs.readFileSync(path.join(CACHE, 'tex', 'piel_albedo.jpg')),
    'image/jpeg',
  )
  const tNormal = glb.image(
    fs.readFileSync(path.join(CACHE, 'tex', 'piel_normal.jpg')),
    'image/jpeg',
  )
  const tOjo = glb.image(fs.readFileSync(path.join(CACHE, 'tex', 'ojo.jpg')), 'image/jpeg')
  glb.json.materials.push(
    {
      name: 'piel',
      pbrMetallicRoughness: {
        baseColorTexture: { index: tAlbedo },
        baseColorFactor: [1, 1, 1, 1],
        metallicFactor: 0,
        roughnessFactor: 0.62,
      },
      normalTexture: { index: tNormal, scale: 0.7 },
    },
    {
      name: 'ropa',
      pbrMetallicRoughness: {
        baseColorFactor: [0.11, 0.12, 0.14, 1],
        metallicFactor: 0,
        roughnessFactor: 0.88,
      },
      doubleSided: false,
    },
    {
      name: 'ojo',
      pbrMetallicRoughness: {
        baseColorTexture: { index: tOjo },
        baseColorFactor: [1, 1, 1, 1],
        metallicFactor: 0,
        roughnessFactor: 0.12,
      },
    },
  )
  const attrs = { POSITION: aPos, NORMAL: aNor, TEXCOORD_0: aUv }
  const objetivos = aTargets.map((a) => ({ POSITION: a }))
  glb.json.meshes.push({
    name: 'Cuerpo',
    primitives: [{ attributes: attrs, indices: aIdxPiel, material: 0, targets: objetivos }],
    extras: { targetNames: d.nombresTarget },
  })

  const ojoM = new Float32Array(d.ojoOrig.length * 3)
  d.ojoOrig.forEach((o, i) => {
    ojoM[i * 3] = d.ojoPos[o][0] * M
    ojoM[i * 3 + 1] = (d.ojoPos[o][1] - d.minY) * M
    ojoM[i * 3 + 2] = d.ojoPos[o][2] * M
  })
  const oPos = glb.accessor(ojoM, 'VEC3', {
    target: 34962,
    min: [0, 0, 0].map((_, k) =>
      Math.min(...Array.from({ length: ojoM.length / 3 }, (_, i) => ojoM[i * 3 + k])),
    ),
    max: [0, 0, 0].map((_, k) =>
      Math.max(...Array.from({ length: ojoM.length / 3 }, (_, i) => ojoM[i * 3 + k])),
    ),
  })
  const oNor = glb.accessor(normales(ojoM, d.ojoTris), 'VEC3', { target: 34962 })
  const oUv = glb.accessor(new Float32Array(d.ojoUv), 'VEC2', { target: 34962 })
  const oIdx = glb.accessor(new Uint32Array(d.ojoTris), 'SCALAR', { target: 34963 })
  const prPos = aM(new Float32Array(d.prenda.pos), d.minY)
  const prMin = [0, 1, 2].map((k) =>
    Math.min(...Array.from({ length: prPos.length / 3 }, (_, i) => prPos[i * 3 + k])),
  )
  const prMax = [0, 1, 2].map((k) =>
    Math.max(...Array.from({ length: prPos.length / 3 }, (_, i) => prPos[i * 3 + k])),
  )
  const pPos = glb.accessor(prPos, 'VEC3', { target: 34962, min: prMin, max: prMax })
  const pEnl = glb.accessor(new Float32Array(d.prenda.enlace), 'VEC3', { target: 34962 })
  const pPes = glb.accessor(new Float32Array(d.prenda.pesos), 'VEC3', { target: 34962 })
  const pIdx = glb.accessor(new Uint32Array(d.prenda.tris), 'SCALAR', { target: 34963 })
  glb.json.meshes.push({
    name: 'Prenda',
    primitives: [
      { attributes: { POSITION: pPos, _ENLACE: pEnl, _PESOS: pPes }, indices: pIdx, material: 1 },
    ],
  })
  glb.json.meshes.push({
    name: 'Ojos',
    primitives: [
      { attributes: { POSITION: oPos, NORMAL: oNor, TEXCOORD_0: oUv }, indices: oIdx, material: 2 },
    ],
  })

  glb.json.nodes.push(
    {
      name: 'Avatar',
      children: [1, 2, 3],
      extras: {
        sexo,
        alturaM: +d.alturaM.toFixed(4),
        regiones: d.regiones,
        fuente: 'MakeHuman hm08 (CC0)',
      },
    },
    { name: 'Cuerpo', mesh: 0 },
    { name: 'Prenda', mesh: 1 },
    { name: 'Ojos', mesh: 2 },
  )
  glb.json.scenes[0].nodes = [0]

  const buf = glb.build()
  const archivo = path.join(SALIDA, `avatar-${sexo}.glb`)
  fs.writeFileSync(archivo, buf)
  console.log(
    `${sexo}: ${(buf.length / 1024).toFixed(0)} KB · ${d.NN} vértices · ${d.tris.length / 3} triángulos · prenda ${d.prenda.tris.length / 3} triángulos · altura ${d.alturaM.toFixed(3)} m · ${d.targets.length} morph targets`,
  )
  for (const r of d.regiones)
    console.log('  ', r.id.padEnd(15), r.perimetroBaseCm.toFixed(1).padStart(6), 'cm')
}
