import { Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/utils/cn'
import { formatNum } from '@/shared/utils/format'
import { medidasDeModelo } from '../modelo'
import { construirAnatomia, esFusible, type MaterialAnat, type PiezaAnatomica } from '../anatomia3d'
import { fusionarMusculos, matrizInversa, type PiezaFusion } from '../fusion'
import {
  construirCuerpo3D,
  espesorGrasa,
  estimarGrasa,
  sinGrasa,
  type Estacion,
  type ParteCuerpo,
  type Sexo,
} from '../modelo3d'
import type { Medicion } from '../types'
import { CuerpoSilueta } from './CuerpoSilueta'

const U = 0.01 // 1 cm en unidades de escena (metros)
const SEGMENTOS = 36
const SEG_ANAT = 88 // resolución de la malla anatómica

export const TONOS_PIEL = [
  { id: 'claro', color: '#f0cdb0', nombre: 'Piel clara' },
  { id: 'media', color: '#d6a176', nombre: 'Piel media' },
  { id: 'canela', color: '#b27a50', nombre: 'Piel canela' },
  { id: 'oscura', color: '#7d5233', nombre: 'Piel oscura' },
] as const

const ROPA_TOP = new THREE.Color('#d9381e')
const ROPA_SHORT = new THREE.Color('#1c1f23')
const CABELLO = new THREE.Color('#2a1d16')

export type Modo3D = 'solo' | 'lado' | 'superpuesta'
/** Capas del cuerpo: músculos (anatomía), músculos + grasa subcutánea, o piel con ropa. */
export type Capa3D = 'musculos' | 'grasa' | 'piel'

interface Props {
  ahora: Medicion
  antes?: Medicion
  modo: Modo3D
  sexo: Sexo
  capa: Capa3D
  className?: string
}

const mezcla = (a: THREE.Color, b: THREE.Color, t: number) =>
  a.clone().lerp(b, Math.min(1, Math.max(0, t)))
const suavizar = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

/**
 * Color de cada punto: piel, camiseta sin mangas (con escote, tirantes y sisas), short y cabello.
 * `th` es el ángulo alrededor de la sección: 0/π = costados, π/2 = frente, 3π/2 = espalda.
 */
function colorEn(parte: ParteCuerpo, y: number, H: number, th: number, piel: THREE.Color) {
  const fr = y / H
  if (parte.zona === 'torso') {
    if (fr > 0.945) return mezcla(piel, CABELLO, suavizar(0.94, 0.955, fr))
    if (fr < 0.565) return mezcla(ROPA_TOP, ROPA_SHORT, suavizar(0.562, 0.552, fr))
    if (fr > 0.74) {
      const c = Math.abs(Math.cos(th)) // 1 = costado, 0 = centro
      const frente = Math.sin(th) > 0
      // Sisas en los costados, tirantes en la zona media, escote al centro
      const tirante = 0.775 + 0.06 * suavizar(0.8, 0.5, c)
      const centro = frente ? 0.755 : 0.8
      const limite = c < 0.5 ? centro + (tirante - centro) * suavizar(0.12, 0.5, c) : tirante
      return mezcla(ROPA_TOP, piel, suavizar(limite - 0.004, limite + 0.004, fr))
    }
    return ROPA_TOP.clone()
  }
  if (parte.zona === 'pierna') {
    // short hasta la mitad del muslo; el resto, piel
    return mezcla(piel, ROPA_SHORT, suavizar(0.39, 0.41, fr))
  }
  return piel.clone()
}

/** Textura procedural de fibras musculares: líneas finas a lo largo del músculo (periódica). */
function texturaFibras() {
  const N = 256
  const canvas = document.createElement('canvas')
  canvas.width = N
  canvas.height = N
  const g = canvas.getContext('2d')!
  const img = g.createImageData(N, N)
  // Suma de senos con frecuencias enteras → la textura se repite sin costuras
  const ondas = Array.from({ length: 34 }, (_, i) => ({
    k: 12 + ((i * 37) % 80),
    fase: (i * 2.399) % (Math.PI * 2),
    a: 0.5 + ((i * 53) % 50) / 100,
  }))
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let v = 0
      for (const o of ondas)
        v +=
          o.a *
          Math.sin(
            (2 * Math.PI * o.k * x) / N + o.fase + 0.9 * Math.sin((2 * Math.PI * (y + o.k)) / N),
          )
      v = v / 9
      const lento = 0.05 * Math.sin((2 * Math.PI * (2 * y + x / 8)) / N)
      const t = Math.min(1, Math.max(0.62, 0.86 + v * 0.16 + lento))
      const i = (y * N + x) * 4
      const c = Math.round(t * 255)
      img.data[i] = img.data[i + 1] = img.data[i + 2] = c
      img.data[i + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

const HEX_ANAT: Record<MaterialAnat, string> = {
  rojo: '#cf4a2c',
  claro: '#e06a40',
  oscuro: '#b03a22',
  crema: '#ecdfc6',
  grasa: '#f2c94c',
  ojo: '#f3efe6',
  iris: '#2a3948',
  labio: '#8e2a24',
  piel: '#e8bb9c',
  dedo: '#e9c7a3',
}
const COL = {
  rojo: new THREE.Color(HEX_ANAT.rojo),
  crema: new THREE.Color(HEX_ANAT.crema),
  craneo: new THREE.Color('#f0e6d4'),
}

/**
 * Color de cada punto en la vista anatómica: músculo rojo, aponeurosis y tendones en crema
 * (vaina del recto abdominal, pelvis, banda iliotibial, clavícula, muñecas y tobillos), cráneo.
 */
function colorAnat(parte: ParteCuerpo, y: number, H: number, th: number) {
  const fr = y / H
  const c = Math.abs(Math.cos(th))
  const frente = Math.sin(th)
  const musculo = COL.rojo
  if (parte.zona === 'torso') {
    if (fr > 0.875) {
      const cara = suavizar(0.05, 0.3, frente) * suavizar(0.95, 0.94, fr)
      return mezcla(COL.craneo, musculo, cara)
    }
    let w = 0
    // Vaina del recto abdominal + línea alba
    w = Math.max(
      w,
      suavizar(0.2, 0.45, frente) *
        suavizar(0.66, 0.5, c) *
        suavizar(0.545, 0.56, fr) *
        suavizar(0.71, 0.695, fr),
    )
    // Clavícula (línea fina al frente)
    w = Math.max(
      w,
      suavizar(0.3, 0.5, frente) * suavizar(0.789, 0.794, fr) * suavizar(0.803, 0.798, fr),
    )
    // Pelvis (el glúteo, por detrás, queda rojo)
    const limite = 0.25 + ((fr - 0.462) / (0.558 - 0.462)) * 0.5 // la V se estrecha hacia abajo
    w = Math.max(
      w,
      suavizar(0.558, 0.545, fr) *
        suavizar(-0.45, -0.05, frente) *
        suavizar(limite + 0.12, limite - 0.1, c),
    )
    return mezcla(musculo, COL.crema, w)
  }
  if (parte.zona === 'pierna') {
    const fuera = -Math.cos(th) * parte.lado
    const banda = suavizar(0.9, 0.97, fuera) * suavizar(0.3, 0.34, fr) * suavizar(0.52, 0.48, fr)
    const tobillo = suavizar(0.062, 0.048, fr)
    return mezcla(musculo, COL.crema, Math.max(banda, tobillo))
  }
  // brazo: tendones de la muñeca
  return mezcla(musculo, COL.crema, suavizar(0.512, 0.492, fr))
}

/** Construye una malla suave (loft) a partir de secciones elípticas. */
function loft(
  estaciones: Estacion[],
  colorFn: (y: number, th: number) => THREE.Color,
  repeticiones = 4,
  SEG = SEGMENTOS,
) {
  const n = estaciones.length
  const pos: number[] = []
  const col: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  let largo = 0
  const Z = new THREE.Vector3(0, 0, 1)

  estaciones.forEach((e, i) => {
    const prev = estaciones[Math.max(i - 1, 0)]
    const next = estaciones[Math.min(i + 1, n - 1)]
    if (i > 0) largo += Math.hypot(e.cx - prev.cx, e.y - prev.y, e.cz - prev.cz) * 0.05
    const T = new THREE.Vector3(next.cx - prev.cx, next.y - prev.y, next.cz - prev.cz).normalize()
    const S = new THREE.Vector3().crossVectors(Z, T).normalize()
    const D = new THREE.Vector3().crossVectors(T, S)
    for (let j = 0; j < SEG; j++) {
      const th = (j / SEG) * Math.PI * 2
      const color = colorFn(e.y, th)
      const p = new THREE.Vector3(e.cx, e.y, e.cz)
        .addScaledVector(S, e.rx * Math.cos(th))
        .addScaledVector(D, e.rz * Math.sin(th))
        .multiplyScalar(U)
      pos.push(p.x, p.y, p.z)
      col.push(color.r, color.g, color.b)
      uv.push((j / SEG) * repeticiones, largo)
    }
  })

  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < SEG; j++) {
      const a = i * SEG + j
      const b = i * SEG + ((j + 1) % SEG)
      const c = (i + 1) * SEG + j
      const d = (i + 1) * SEG + ((j + 1) % SEG)
      idx.push(a, b, c, b, d, c)
    }
  }

  // Tapas en ambos extremos
  const tapa = (anillo: number, arriba: boolean) => {
    const e = estaciones[anillo]
    const centro = pos.length / 3
    pos.push(e.cx * U, e.y * U, e.cz * U)
    const c = colorFn(e.y, Math.PI / 2)
    col.push(c.r, c.g, c.b)
    uv.push(0, largo)
    for (let j = 0; j < SEG; j++) {
      const r0 = anillo * SEG + j
      const r1 = anillo * SEG + ((j + 1) % SEG)
      if (arriba) idx.push(centro, r0, r1)
      else idx.push(centro, r1, r0)
    }
  }
  tapa(0, false)
  tapa(n - 1, true)

  const g = new THREE.BufferGeometry()
  g.userData = { anillos: n, segmentos: SEG }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function elipsoide(rx: number, ry: number, rz: number, x: number, y: number, z: number) {
  const g = new THREE.SphereGeometry(1, 28, 18)
  g.scale(rx * U, ry * U, rz * U)
  g.translate(x * U, y * U, z * U)
  return g
}

interface Figura {
  grupo: THREE.Group
  liberar: () => void
}

/** Convierte una pieza anatómica en un volumen para fundir con la malla. */
const CARA = /^(orbicular|frontal|masetero|esternocleido|labios|traquea)/
/** Partes del cuerpo sobre las que actúa cada músculo (evita que deforme zonas ajenas). */
function zonasDe(id: string): ParteCuerpo['zona'][] {
  if (/^(recto|vasto|aductores|isquio|sartorio|rotula|tendonRot|gemelo|tibial|aquiles)/.test(id))
    return ['pierna']
  if (/^(biceps|triceps|flexores|extensores)/.test(id)) return ['brazo']
  if (/^deltoides/.test(id)) return ['brazo', 'torso']
  return ['torso']
}

function aFusion(p: PiezaAnatomica): PiezaFusion & { zonas: ParteCuerpo['zona'][] } {
  const color = new THREE.Color(HEX_ANAT[p.material])
  const r: [number, number, number] =
    p.forma === 'capsula'
      ? [p.tam[0] * U, (p.tam[1] / 2 + p.tam[0]) * U, p.tam[2] * U]
      : [p.tam[0] * U, p.tam[1] * U, p.tam[2] * U]
  return {
    c: [p.pos[0] * U, p.pos[1] * U, p.pos[2] * U],
    r,
    inv: matrizInversa(p.eje),
    color: [color.r, color.g, color.b],
    caja: p.forma === 'caja',
    amp: CARA.test(p.id) ? 0.45 : 1,
    zonas: zonasDe(p.id),
  }
}

/** Ruido barato y suave para variar el tono de la carne (jaspeado). */
const jaspe = (x: number, y: number, z: number) =>
  Math.sin(x * 190 + Math.sin(y * 70)) *
  Math.sin(z * 160 + Math.sin(x * 90)) *
  Math.sin(y * 120 + 1.3)

/** Malla anatómica: base densa + músculos fundidos con la superficie + jaspeado. */
function mallaAnatomica(est: Estacion[], parte: ParteCuerpo, H: number, fusibles: PiezaFusion[]) {
  const rep = parte.zona === 'torso' ? 8 : 4
  const g = loft(est, (y, th) => colorAnat(parte, y, H, th), rep, SEG_ANAT)
  const { anillos, segmentos } = g.userData as { anillos: number; segmentos: number }
  const pos = g.getAttribute('position') as THREE.BufferAttribute
  const col = g.getAttribute('color') as THREE.BufferAttribute
  const nor = g.getAttribute('normal') as THREE.BufferAttribute
  const r = fusionarMusculos({
    pos: pos.array as Float32Array,
    nor: nor.array as Float32Array,
    col: col.array as Float32Array,
    anillos,
    segmentos,
    piezas: fusibles,
    ganancia: 1.7,
    suavizado: 1,
  })
  pos.array.set(r.pos)
  const c = r.col
  for (let i = 0; i < c.length / 3; i++) {
    const j = 1 + 0.07 * jaspe(r.pos[i * 3], r.pos[i * 3 + 1], r.pos[i * 3 + 2])
    c[i * 3] *= j
    c[i * 3 + 1] *= j
    c[i * 3 + 2] *= j
  }
  col.array.set(c)
  pos.needsUpdate = true
  col.needsUpdate = true
  g.computeVertexNormals()
  return g
}

interface OpcionesFigura {
  sexo: Sexo
  capa: Capa3D
  piel: string
  fantasma: boolean
  textura: THREE.Texture
}

const SPHERE = new THREE.SphereGeometry(1, 22, 16)
const CAJA = new RoundedBoxGeometry(2, 2, 2, 3, 0.55)
const Y_AXIS = new THREE.Vector3(0, 1, 0)

function crearFigura(m: Medicion, o: OpcionesFigura): Figura {
  const modelo = medidasDeModelo(m)
  const exterior = construirCuerpo3D(modelo, o.sexo)
  const H = exterior.alturaCm
  const grupo = new THREE.Group()
  const recursos: Array<{ dispose: () => void }> = []
  const guardar = <T extends { dispose: () => void }>(r: T) => {
    recursos.push(r)
    return r
  }

  // ── Fantasma: solo el contorno translúcido del cuerpo medido (comparación superpuesta)
  if (o.fantasma) {
    const mat = guardar(
      new THREE.MeshStandardMaterial({
        color: '#8e949c',
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        roughness: 0.8,
      }),
    )
    for (const p of exterior.partes) {
      const g = guardar(loft(p.estaciones, () => COL.crema))
      const mesh = new THREE.Mesh(g, mat)
      mesh.renderOrder = 2
      grupo.add(mesh)
    }
    return { grupo, liberar: () => recursos.forEach((r) => r.dispose()) }
  }

  const agregar = (g: THREE.BufferGeometry, mat: THREE.Material, sombra = true) => {
    const mesh = new THREE.Mesh(g, mat)
    mesh.castShadow = sombra
    mesh.receiveShadow = true
    grupo.add(mesh)
    return mesh
  }

  const pieza = (
    forma: 'elipsoide' | 'capsula' | 'caja',
    pos: [number, number, number],
    tam: [number, number, number],
    eje: [number, number, number] | undefined,
    mat: THREE.Material,
  ) => {
    let mesh: THREE.Mesh
    if (forma === 'elipsoide' || forma === 'caja') {
      mesh = new THREE.Mesh(forma === 'caja' ? CAJA : SPHERE, mat)
      mesh.scale.set(tam[0] * U, tam[1] * U, tam[2] * U)
    } else {
      const g = guardar(new THREE.CapsuleGeometry(tam[0] * U, Math.max(0.01, tam[1]) * U, 4, 10))
      mesh = new THREE.Mesh(g, mat)
    }
    mesh.position.set(pos[0] * U, pos[1] * U, pos[2] * U)
    if (eje) mesh.quaternion.setFromUnitVectors(Y_AXIS, new THREE.Vector3(...eje).normalize())
    mesh.castShadow = true
    mesh.receiveShadow = true
    grupo.add(mesh)
    return mesh
  }

  // ───────── Piel con ropa ─────────
  if (o.capa === 'piel') {
    const mat = guardar(
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.52,
        sheen: 0.6,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color('#ffd9c2'),
        clearcoat: 0.12,
        clearcoatRoughness: 0.6,
      }),
    )
    const pielColor = new THREE.Color(o.piel)
    for (const p of exterior.partes) {
      agregar(guardar(loft(p.estaciones, (y, th) => colorEn(p, y, H, th, pielColor))), mat)
    }
    const solido = (hex: string, rough = 0.55) =>
      guardar(new THREE.MeshStandardMaterial({ color: hex, roughness: rough }))
    const matPiel = solido(o.piel)
    const matTop = solido('#d9381e')
    const matZapato = solido('#16181c', 0.4)
    const matSuela = solido('#eceae6', 0.7)
    for (const mano of exterior.manos) {
      const g = elipsoide(3.4, 9.2, 2.3, mano.x, mano.y - 6.2, 0.5)
      g.rotateZ(mano.lado * -0.06)
      agregar(guardar(g), matPiel)
    }
    for (const pie of exterior.pies) {
      agregar(guardar(elipsoide(4.7, 3.6, 12.8, pie.x, 3.9, pie.z)), matZapato)
      agregar(guardar(elipsoide(4.9, 1.1, 13.2, pie.x, 1.3, pie.z + 0.2)), matSuela)
    }
    const c = exterior.cabeza
    agregar(guardar(elipsoide(1.1, 2.3, 1.8, 0, c.y - 0.4, c.z + 9.7)), matPiel)
    agregar(guardar(elipsoide(0.9, 2.7, 1.5, -c.rx - 0.2, c.y, c.z - 0.5)), matPiel)
    agregar(guardar(elipsoide(0.9, 2.7, 1.5, c.rx + 0.2, c.y, c.z - 0.5)), matPiel)
    // Busto (bajo la camiseta)
    for (const a of construirAnatomia(exterior, o.sexo).filter((x) => x.id.startsWith('mama'))) {
      pieza(a.forma, a.pos, [a.tam[0] * 0.96, a.tam[1] * 0.9, a.tam[2] * 0.7], a.eje, matTop)
    }
    return { grupo, liberar: () => recursos.forEach((r) => r.dispose()) }
  }

  // ───────── Anatomía: músculos (y opcionalmente grasa) ─────────
  const grasaPct = m.grasaPct ?? estimarGrasa(modelo.imc, o.sexo)
  const espesor = espesorGrasa(grasaPct)
  // Base muscular densa (más estaciones) = cuerpo medido menos grasa
  const musculo = sinGrasa(construirCuerpo3D(modelo, o.sexo, 2.4), espesor)

  const base = {
    map: o.textura,
    bumpMap: o.textura,
    bumpScale: 1.5,
    roughness: 0.4,
    clearcoat: 0.55,
    clearcoatRoughness: 0.32,
    sheen: 0.35,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#ff9b7a'),
  }
  const matBase = guardar(
    new THREE.MeshPhysicalMaterial({ ...base, color: '#ffffff', vertexColors: true }),
  )
  const matAnat = {} as Record<MaterialAnat, THREE.Material>
  for (const k of Object.keys(HEX_ANAT) as MaterialAnat[]) {
    const lisa = k === 'ojo' || k === 'iris' || k === 'grasa'
    matAnat[k] = guardar(
      new THREE.MeshPhysicalMaterial({
        ...base,
        color: HEX_ANAT[k],
        map: lisa ? null : o.textura,
        bumpMap: lisa ? null : o.textura,
        roughness: k === 'ojo' || k === 'iris' ? 0.12 : base.roughness,
        clearcoat: k === 'ojo' || k === 'iris' ? 1 : base.clearcoat,
      }),
    )
  }

  const piezas = construirAnatomia(musculo, o.sexo)
  const fusibles = piezas.filter(esFusible).map(aFusion)
  for (const p of musculo.partes) {
    agregar(guardar(mallaAnatomica(p.estaciones, p, H, fusibles)), matBase)
  }
  // Objetos sueltos: ojos, dedos, pies, orejas, nariz, palmas y tejido de las mamas
  for (const a of piezas.filter((x) => !esFusible(x))) {
    pieza(a.forma, a.pos, a.tam, a.eje, matAnat[a.material])
  }

  // Capa de grasa subcutánea: envoltura amarilla translúcida al tamaño medido
  if (o.capa === 'grasa') {
    const matGrasa = guardar(
      new THREE.MeshPhysicalMaterial({
        color: '#f4cf55',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        roughness: 0.35,
        clearcoat: 0.5,
      }),
    )
    for (const p of exterior.partes) {
      const est = p.zona === 'torso' ? p.estaciones.filter((e) => e.y <= 0.855 * H) : p.estaciones
      const mesh = new THREE.Mesh(guardar(loft(est, () => COL.crema)), matGrasa)
      mesh.renderOrder = 3
      grupo.add(mesh)
    }
  }

  return { grupo, liberar: () => recursos.forEach((r) => r.dispose()) }
}

const ANGULOS = { frente: 0, perfil: Math.PI / 2, espalda: Math.PI } as const
type Vista = keyof typeof ANGULOS

export default function Cuerpo3D({ ahora, antes, modo, sexo, capa, className }: Props) {
  const contenedor = useRef<HTMLDivElement>(null)
  const estado = useRef({
    rot: -0.5,
    vel: 0,
    objetivo: null as number | null,
    auto: false,
    zoom: 1,
    arrastrando: false,
    ultimoX: 0,
  })
  const [tono, setTono] = useState<(typeof TONOS_PIEL)[number]['id']>('media')
  const [auto, setAuto] = useState(
    () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  )
  const [fallo, setFallo] = useState(false)

  const piel = TONOS_PIEL.find((t) => t.id === tono)!.color
  const comparar = !!antes && modo !== 'solo'
  const alturaMax = Math.max(ahora.estaturaCm, comparar ? (antes?.estaturaCm ?? 0) : 0)
  const resumen = useMemo(
    () =>
      `Modelo 3D del cuerpo: ${formatNum(ahora.pesoKg)} kg, ${ahora.estaturaCm} cm.` +
      (comparar && antes ? ` Comparado con ${formatNum(antes.pesoKg)} kg.` : ''),
    [ahora, antes, comparar],
  )

  useEffect(() => {
    estado.current.auto = auto
  }, [auto])

  useEffect(() => {
    const host = contenedor.current
    if (!host) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      setFallo(true)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    // Fondo sólido igual a la tarjeta (necesario para la oclusión ambiental) y sigue el tema
    const fondo = new THREE.Color()
    const aplicarFondo = () => {
      const v = getComputedStyle(document.documentElement)
        .getPropertyValue('--surface')
        .trim()
        .split(/\s+/)
      const [h, sat, l] = v.map((x) => parseFloat(x))
      if ([h, sat, l].every(Number.isFinite))
        fondo.setHSL(h / 360, sat / 100, l / 100, THREE.SRGBColorSpace)
      renderer.setClearColor(fondo, 1)
    }
    aplicarFondo()
    const tema = new MutationObserver(aplicarFondo)
    tema.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    renderer.domElement.className = 'block size-full touch-pan-y cursor-grab active:cursor-grabbing'
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const entorno = new RoomEnvironment()
    scene.environment = pmrem.fromScene(entorno, 0.04).texture
    scene.environmentIntensity = 0.8

    scene.add(new THREE.HemisphereLight('#ffffff', '#8a8f98', 0.35))
    const key = new THREE.DirectionalLight('#fff3e6', 2.4)
    key.position.set(1.2, 4.4, 2.4)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.left = -1.4
    key.shadow.camera.right = 1.4
    key.shadow.camera.top = 2.4
    key.shadow.camera.bottom = -0.4
    key.shadow.camera.near = 0.5
    key.shadow.camera.far = 9
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.01
    scene.add(key)
    const rim = new THREE.DirectionalLight('#cfe0ff', 1.1)
    rim.position.set(-2.4, 2.2, -2.2)
    scene.add(rim)

    // Suelo: recibe sombra y un disco tenue bajo cada figura
    const suelo = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ opacity: 0.22 }),
    )
    suelo.receiveShadow = true
    scene.add(suelo)

    const textura = texturaFibras()
    const figuras: Figura[] = []
    const pivotes: THREE.Group[] = []
    const separacion = 0.5
    const colocar = (m: Medicion, x: number, fantasma: boolean) => {
      const fig = crearFigura(m, { sexo, capa, piel, fantasma, textura })
      const pivote = new THREE.Group()
      pivote.position.x = x
      pivote.add(fig.grupo)
      scene.add(pivote)
      figuras.push(fig)
      pivotes.push(pivote)
      return pivote
    }

    const discos: THREE.Mesh[] = []
    const disco = (x: number) => {
      const d = new THREE.Mesh(
        new THREE.RingGeometry(0.34, 0.36, 64).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#9aa0a8', transparent: true, opacity: 0.55 }),
      )
      d.position.set(x, 0.001, 0)
      scene.add(d)
      discos.push(d)
    }

    if (comparar && antes && modo === 'lado') {
      colocar(antes, -separacion, false)
      colocar(ahora, separacion, false)
      disco(-separacion)
      disco(separacion)
    } else if (comparar && antes && modo === 'superpuesta') {
      colocar(ahora, 0, false)
      colocar(antes, 0, true)
      disco(0)
    } else {
      colocar(ahora, 0, false)
      disco(0)
    }

    const camara = new THREE.PerspectiveCamera(28, 1, 0.1, 50)

    // Postproceso: oclusión ambiental (sombreado de contacto entre músculos y pliegues)
    let composer: EffectComposer | null = null
    let gtao: GTAOPass | null = null
    try {
      composer = new EffectComposer(renderer)
      composer.addPass(new RenderPass(scene, camara))
      gtao = new GTAOPass(scene, camara, 512, 512)
      gtao.output = GTAOPass.OUTPUT.Default
      gtao.updateGtaoMaterial({
        radius: 0.09,
        distanceExponent: 1.4,
        thickness: 1,
        scale: 1.25,
        samples: 16,
        distanceFallOff: 1,
        screenSpaceRadius: false,
      })
      gtao.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 6,
        radiusExponent: 1,
        rings: 2,
        samples: 16,
      })
      composer.addPass(gtao)
      composer.addPass(new OutputPass())
    } catch {
      composer = null
      gtao = null
    }
    const mitadAncho = modo === 'lado' && comparar ? 0.95 : 0.55

    const ajustar = () => {
      const w = host.clientWidth || 1
      const h = host.clientHeight || 1
      renderer.setSize(w, h, false)
      composer?.setSize(w, h)
      gtao?.setSize(w, h)
      camara.aspect = w / h
      const tan = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2))
      const dV = (alturaMax * U * 0.62) / tan
      const dH = mitadAncho / (tan * camara.aspect)
      const d = Math.max(dV, dH) * estado.current.zoom
      camara.position.set(0, alturaMax * U * 0.5, d)
      camara.lookAt(0, alturaMax * U * 0.46, 0)
      camara.updateProjectionMatrix()
    }
    ajustar()
    const ro = new ResizeObserver(ajustar)
    ro.observe(host)

    // Interacción: arrastrar para girar, rueda para acercar
    const el = renderer.domElement
    const abajo = (e: PointerEvent) => {
      estado.current.arrastrando = true
      estado.current.ultimoX = e.clientX
      estado.current.vel = 0
      estado.current.objetivo = null
      el.setPointerCapture(e.pointerId)
      setAuto(false)
    }
    const mover = (e: PointerEvent) => {
      if (!estado.current.arrastrando) return
      const dx = e.clientX - estado.current.ultimoX
      estado.current.ultimoX = e.clientX
      estado.current.rot += dx * 0.01
      estado.current.vel = dx * 0.01
    }
    const arriba = () => {
      estado.current.arrastrando = false
    }
    const rueda = (e: WheelEvent) => {
      e.preventDefault()
      estado.current.zoom = THREE.MathUtils.clamp(
        estado.current.zoom * (1 + e.deltaY * 0.001),
        0.55,
        1.5,
      )
      ajustar()
    }
    el.addEventListener('pointerdown', abajo)
    el.addEventListener('pointermove', mover)
    el.addEventListener('pointerup', arriba)
    el.addEventListener('pointercancel', arriba)
    el.addEventListener('wheel', rueda, { passive: false })

    let anterior = performance.now()
    renderer.setAnimationLoop(() => {
      const ahoraMs = performance.now()
      const dt = Math.min((ahoraMs - anterior) / 1000, 0.05)
      anterior = ahoraMs
      const s = estado.current
      if (!s.arrastrando) {
        if (s.objetivo != null) {
          let diff = s.objetivo - s.rot
          diff = Math.atan2(Math.sin(diff), Math.cos(diff))
          s.rot += diff * Math.min(1, dt * 8)
          if (Math.abs(diff) < 0.002) s.objetivo = null
        } else if (s.auto) {
          s.rot += dt * 0.5
        } else {
          s.rot += s.vel
          s.vel *= 0.92
        }
      }
      pivotes.forEach((p) => (p.rotation.y = s.rot))
      if (composer) composer.render()
      else renderer.render(scene, camara)
    })

    return () => {
      renderer.setAnimationLoop(null)
      ro.disconnect()
      el.removeEventListener('pointerdown', abajo)
      el.removeEventListener('pointermove', mover)
      el.removeEventListener('pointerup', arriba)
      el.removeEventListener('pointercancel', arriba)
      el.removeEventListener('wheel', rueda)
      figuras.forEach((f) => f.liberar())
      textura.dispose()
      tema.disconnect()
      composer?.dispose()
      discos.forEach((d) => {
        d.geometry.dispose()
        ;(d.material as THREE.Material).dispose()
      })
      suelo.geometry.dispose()
      ;(suelo.material as THREE.Material).dispose()
      scene.environment?.dispose()
      entorno.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [ahora, antes, modo, comparar, piel, alturaMax, sexo, capa])

  const irA = (v: Vista) => {
    estado.current.objetivo = ANGULOS[v]
    estado.current.vel = 0
    setAuto(false)
  }

  if (fallo) {
    return (
      <div className={cn('text-center', className)}>
        <p className="mb-2 text-sm text-muted-foreground">
          Tu navegador no permite gráficos 3D. Mostramos la silueta 2D.
        </p>
        <CuerpoSilueta medicion={ahora} className="mx-auto max-h-[30rem] w-full" />
      </div>
    )
  }

  return (
    <div className={cn('relative', className)}>
      <div ref={contenedor} className="h-[34rem] w-full" role="img" aria-label={resumen} />
      <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 p-2">
        <div role="group" aria-label="Vista del modelo" className="flex gap-1">
          {(Object.keys(ANGULOS) as Vista[]).map((v) => (
            <Button
              key={v}
              size="sm"
              variant="outline"
              onClick={() => irA(v)}
              className="capitalize"
            >
              {v}
            </Button>
          ))}
          <Button
            size="sm"
            variant="outline"
            aria-pressed={auto}
            aria-label={auto ? 'Detener giro automático' : 'Girar automáticamente'}
            onClick={() => setAuto((a) => !a)}
          >
            {auto ? <Pause className="size-4" /> : <Play className="size-4" />}
          </Button>
          <Button
            size="sm"
            variant="outline"
            aria-label="Restablecer zoom"
            onClick={() => {
              estado.current.zoom = 1
              irA('frente')
            }}
          >
            <RotateCcw className="size-4" />
          </Button>
        </div>
        <div
          role="radiogroup"
          aria-label="Tono de piel"
          className={cn('flex gap-1.5', capa !== 'piel' && 'invisible')}
        >
          {TONOS_PIEL.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={tono === t.id}
              aria-label={t.nombre}
              onClick={() => setTono(t.id)}
              style={{ background: t.color }}
              className={cn(
                'size-7 rounded-full border-2 border-surface ring-1 ring-border',
                tono === t.id && 'ring-2 ring-foreground',
              )}
            />
          ))}
        </div>
      </div>
      <p className="pointer-events-none absolute left-3 top-2 text-xs text-muted-foreground">
        Arrastra para girar · rueda para acercar
      </p>
    </div>
  )
}
