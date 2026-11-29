import type { BufferGeometry, Group, Mesh, MeshStandardMaterial } from 'three'
import type { DatosAvatar, RegionGLB } from './motor'

/** Todo lo que la escena necesita de un GLB de avatar ya cargado. */
export interface AvatarCargado {
  datos: DatosAvatar
  uv: Float32Array
  idxPiel: Uint32Array
  /** Ropa interior: malla aparte cuyos vértices son combinaciones de 3 vértices de la piel */
  prenda: { pos: Float32Array; idx: Uint32Array; enlace: Float32Array; pesos: Float32Array }
  matPiel: MeshStandardMaterial
  /** Malla de los ojos (rígida, con su textura) */
  ojos: Mesh | null
}

/** Concatena arreglos de índices en un Uint32Array. */
function unir(...partes: ArrayLike<number>[]): Uint32Array {
  const out = new Uint32Array(partes.reduce((n, p) => n + p.length, 0))
  let o = 0
  for (const p of partes) {
    out.set(p as ArrayLike<number> & ArrayLike<number>, o)
    o += p.length
  }
  return out
}

/**
 * Extrae del GLB los datos del cuerpo: posiciones, deltas de los morph targets y las regiones de
 * medición (guardadas en el `extras` del nodo raíz). Lanza un error claro si el archivo no cumple el contrato.
 */
export function extraerAvatar(escena: Group): AvatarCargado {
  const raiz = escena.getObjectByName('Avatar')
  const meta = raiz?.userData as
    { sexo?: 'hombre' | 'mujer'; alturaM?: number; regiones?: RegionGLB[] } | undefined
  if (!meta?.regiones?.length || !meta.alturaM || !meta.sexo) {
    throw new Error('El archivo GLB no trae los metadatos del avatar (regiones, altura y sexo).')
  }

  const mallas: Mesh[] = []
  escena.traverse((o) => {
    if ((o as Mesh).isMesh) mallas.push(o as Mesh)
  })
  const mat = (m: Mesh) => (Array.isArray(m.material) ? m.material[0] : m.material)
  const piel = mallas.find((m) => mat(m).name === 'piel')
  const ropa = mallas.find((m) => mat(m).name === 'ropa')
  const ojos = mallas.find((m) => mat(m).name === 'ojo') ?? null
  if (!piel || !ropa) throw new Error('El GLB debe tener materiales «piel» y «ropa» en el cuerpo.')

  const g = piel.geometry as BufferGeometry
  const posAttr = g.getAttribute('position')
  const uvAttr = g.getAttribute('uv')
  const morphAttrs = g.morphAttributes.position
  const nombres = Object.keys(piel.morphTargetDictionary ?? {})
  if (!morphAttrs?.length || !nombres.length)
    throw new Error('El GLB no incluye morph targets para las medidas.')

  const morphs: Record<string, Float32Array> = {}
  for (const n of nombres) {
    const i = piel.morphTargetDictionary![n]
    morphs[n] = morphAttrs[i].array as Float32Array
  }

  return {
    datos: {
      sexo: meta.sexo,
      alturaM: meta.alturaM,
      posBase: new Float32Array(posAttr.array as ArrayLike<number>),
      indices: unir(piel.geometry.index!.array),
      morphs,
      regiones: meta.regiones,
    },
    uv: new Float32Array(uvAttr.array as ArrayLike<number>),
    idxPiel: unir(piel.geometry.index!.array),
    prenda: {
      pos: new Float32Array(ropa.geometry.getAttribute('position').array as ArrayLike<number>),
      idx: unir(ropa.geometry.index!.array),
      enlace: new Float32Array(ropa.geometry.getAttribute('_enlace').array as ArrayLike<number>),
      pesos: new Float32Array(ropa.geometry.getAttribute('_pesos').array as ArrayLike<number>),
    },
    matPiel: mat(piel) as MeshStandardMaterial,
    ojos,
  }
}
