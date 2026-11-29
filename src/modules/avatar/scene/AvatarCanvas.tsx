import {
  ContactShadows,
  Environment,
  Html,
  Lightformer,
  Line,
  OrbitControls,
  useGLTF,
} from '@react-three/drei'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { REGIONES, REGION_POR_ID, type RegionId } from '../data/regiones'
import { extraerAvatar, type AvatarCargado } from '../engine/cargar'
import type { V3 } from '../engine/corte'
import { resolverAvatar, type Contorno3D, type SalidaMotor } from '../engine/motor'
import { gruposDePosicion, regionMasCercana, soldarNormales } from '../engine/seleccion'
import { DIRECCION_VISTA, TONOS_PIEL, type TonoId, type VistaId } from './tipos'

const FOV = 28
/** Separación (m) de la ropa respecto a la piel */
const GROSOR_PRENDA = 0.004
export const urlAvatar = (sexo: 'hombre' | 'mujer') =>
  `${import.meta.env.BASE_URL}models/avatar-${sexo}.glb`

export interface PerfilCorporal {
  valoresCm: Partial<Record<RegionId, number>>
  estaturaCm: number
  imc?: number
}

export interface AvatarCanvasProps {
  sexo: 'hombre' | 'mujer'
  /** Evaluación activa */
  actual: PerfilCorporal
  /** Evaluación con la que se compara (se dibuja como silueta translúcida) */
  comparar?: PerfilCorporal
  seleccion: RegionId | null
  onSeleccion: (id: RegionId | null) => void
  /** Regiones con dato en la evaluación activa */
  medidos: ReadonlySet<RegionId>
  vista: VistaId
  etiquetas: boolean
  tono: TonoId
  oscuro: boolean
  /** Valores a mostrar en las etiquetas (cm) */
  valoresEtiqueta: Partial<Record<RegionId, number>>
  onFueraDeRango?: (ids: RegionId[]) => void
}

// ───────────────────────── Cuerpo ─────────────────────────
function Cuerpo({
  avatar,
  pos,
  fantasma,
  tono,
  onClick,
  onMover,
  onSalir,
}: {
  avatar: AvatarCargado
  pos: Float32Array
  fantasma?: boolean
  tono: TonoId
  onClick?: (e: ThreeEvent<MouseEvent>) => void
  onMover?: (e: ThreeEvent<PointerEvent>) => void
  onSalir?: () => void
}) {
  const grupos = useMemo(() => gruposDePosicion(avatar.datos.posBase), [avatar])
  const gruposPrenda = useMemo(() => gruposDePosicion(avatar.prenda.pos), [avatar])
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(avatar.datos.posBase), 3))
    g.setAttribute('uv', new THREE.BufferAttribute(avatar.uv, 2))
    g.setIndex(new THREE.BufferAttribute(Uint32Array.from(avatar.idxPiel), 1))
    return g
  }, [avatar])
  const geoPrenda = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(avatar.prenda.pos), 3))
    g.setIndex(new THREE.BufferAttribute(Uint32Array.from(avatar.prenda.idx), 1))
    return g
  }, [avatar])

  useLayoutEffect(() => {
    const a = geo.getAttribute('position') as THREE.BufferAttribute
    a.array.set(pos)
    a.needsUpdate = true
    geo.computeVertexNormals()
    const n = geo.getAttribute('normal') as THREE.BufferAttribute
    soldarNormales(n.array as Float32Array, grupos)
    n.needsUpdate = true
    geo.computeBoundingSphere()
    geo.computeBoundingBox()

    // La prenda sigue a la piel: cada vértice es una combinación de 3 vértices del cuerpo, separada 4 mm
    const { enlace, pesos } = avatar.prenda
    const pp = geoPrenda.getAttribute('position') as THREE.BufferAttribute
    const out = pp.array as Float32Array
    const nor = n.array as Float32Array
    for (let v = 0; v < out.length / 3; v++) {
      let x = 0
      let y = 0
      let z = 0
      for (let k = 0; k < 3; k++) {
        const w = pesos[v * 3 + k]
        if (w === 0) continue
        const i = enlace[v * 3 + k] * 3
        x += w * (pos[i] + nor[i] * GROSOR_PRENDA)
        y += w * (pos[i + 1] + nor[i + 1] * GROSOR_PRENDA)
        z += w * (pos[i + 2] + nor[i + 2] * GROSOR_PRENDA)
      }
      out[v * 3] = x
      out[v * 3 + 1] = y
      out[v * 3 + 2] = z
    }
    pp.needsUpdate = true
    geoPrenda.computeVertexNormals()
    const np = geoPrenda.getAttribute('normal') as THREE.BufferAttribute
    soldarNormales(np.array as Float32Array, gruposPrenda)
    np.needsUpdate = true
    geoPrenda.computeBoundingSphere()
  }, [geo, geoPrenda, pos, grupos, gruposPrenda, avatar])

  const materiales = useMemo(() => {
    const base = avatar.matPiel
    if (fantasma) {
      const m = new THREE.MeshStandardMaterial({
        color: '#8d96a3',
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        roughness: 0.9,
      })
      return [m, m]
    }
    const piel = new THREE.MeshPhysicalMaterial({
      map: base.map,
      normalMap: base.normalMap,
      normalScale: new THREE.Vector2(0.1, 0.1),
      roughness: 0.58,
      metalness: 0,
      sheen: 0.55,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color('#ffd2c0'),
      clearcoat: 0.06,
      clearcoatRoughness: 0.5,
    })
    const ropa = new THREE.MeshStandardMaterial({
      color: '#1d2025',
      roughness: 0.82,
      metalness: 0,
      side: THREE.DoubleSide,
    })
    return [piel, ropa]
  }, [avatar, fantasma])

  useEffect(() => {
    if (fantasma) return
    const t = TONOS_PIEL.find((x) => x.id === tono)!
    ;(materiales[0] as THREE.MeshPhysicalMaterial).color.setRGB(t.mult[0], t.mult[1], t.mult[2])
  }, [materiales, tono, fantasma])

  useEffect(
    () => () => {
      geo.dispose()
      geoPrenda.dispose()
      for (const m of new Set(materiales)) m.dispose()
    },
    [geo, geoPrenda, materiales],
  )

  return (
    <group>
      <mesh
        geometry={geo}
        material={materiales[0]}
        castShadow={!fantasma}
        receiveShadow={!fantasma}
        renderOrder={fantasma ? 2 : 0}
        onClick={onClick}
        onPointerMove={onMover}
        onPointerOut={onSalir}
      />
      {!fantasma && (
        <mesh
          geometry={geoPrenda}
          material={materiales[1]}
          castShadow
          receiveShadow
          onClick={onClick}
          onPointerMove={onMover}
          onPointerOut={onSalir}
        />
      )}
    </group>
  )
}

/** Desplazamiento vertical (m) de ciertas etiquetas para que no se pisen con las del tronco. */
const DESPLAZ_ETIQUETA: Partial<Record<RegionId, number>> = { brazoIzq: -0.06, brazoDer: -0.06 }

/** Etiquetas del tronco alternadas a derecha e izquierda (cuello, hombros, pecho, cintura, abdomen, cadera). */
const LADOS_TRONCO: Partial<Record<RegionId, 1 | -1>> = {
  cuello: 1,
  hombros: -1,
  pecho: 1,
  cintura: -1,
  abdomen: 1,
  cadera: -1,
}

// ───────────────────────── Cinta métrica ─────────────────────────
function anclaje(id: RegionId, c: Contorno3D): { punto: V3; fuera: V3 } {
  const reg = REGION_POR_ID[id]
  const lateral = reg.lado === 'izquierdo' ? 1 : reg.lado === 'derecho' ? -1 : 0
  const dir: V3 = lateral ? [lateral, 0, 0.25] : [0, 0, 1]
  let mejor = c.puntos[0]
  let dMax = -Infinity
  for (const p of c.puntos) {
    const d = p[0] * dir[0] + p[2] * dir[2]
    if (d > dMax) {
      dMax = d
      mejor = p
    }
  }
  const n = Math.hypot(dir[0], dir[2]) || 1
  return { punto: mejor, fuera: [dir[0] / n, 0, dir[2] / n] }
}

function Cinta({
  id,
  lado,
  contorno,
  seleccionada,
  hover,
  medida,
  oscuro,
  etiqueta,
  onClick,
}: {
  id: RegionId
  /** Lado de la etiqueta en el tronco (+1 derecha de la pantalla, −1 izquierda): alterna para que no se pisen */
  lado: 1 | -1
  contorno: Contorno3D
  seleccionada: boolean
  hover: boolean
  medida: boolean
  oscuro: boolean
  etiqueta?: string
  onClick: () => void
}) {
  const pts = useMemo(() => {
    const c = contorno.puntos
    const cx = c.reduce((s, p) => s + p[0], 0) / c.length
    const cz = c.reduce((s, p) => s + p[2], 0) / c.length
    // la cinta se separa ~3 % de la piel para que no se pierda por z-fighting
    const f = (p: V3): [number, number, number] => [
      cx + (p[0] - cx) * 1.03,
      p[1],
      cz + (p[2] - cz) * 1.03,
    ]
    return [...c.map(f), f(c[0])]
  }, [contorno])
  const { punto, fuera, torso } = useMemo(() => {
    const a = anclaje(id, { ...contorno, puntos: pts.slice(0, -1) as V3[] })
    const esTorso = !REGION_POR_ID[id].lado
    return { punto: a.punto, fuera: esTorso ? ([lado, 0, 0.12] as V3) : a.fuera, torso: esTorso }
  }, [id, contorno, pts, lado])
  // Las etiquetas del tronco van en columnas laterales (fuera de los brazos) y se unen con una línea guía
  const distEtiqueta = torso ? Math.max(0.1, 0.62 - Math.abs(punto[0])) : 0.06
  const posEtiqueta: V3 = [
    punto[0] + fuera[0] * distEtiqueta,
    punto[1] + (DESPLAZ_ETIQUETA[id] ?? 0),
    punto[2] + fuera[2] * distEtiqueta,
  ]

  const neutro = oscuro ? '#e6e8eb' : '#23272d'
  const color = seleccionada
    ? '#e5391c'
    : hover
      ? oscuro
        ? '#ffffff'
        : '#000000'
      : medida
        ? neutro
        : '#8b929b'
  const nombre = REGION_POR_ID[id].nombre

  return (
    <group>
      <Line
        points={pts}
        color={color}
        lineWidth={seleccionada ? 4.2 : hover ? 3 : medida ? 2.2 : 1.6}
        dashed={!medida && !seleccionada}
        dashSize={0.018}
        gapSize={0.014}
        transparent
        opacity={seleccionada ? 1 : medida ? 0.9 : 0.7}
      />
      <mesh
        position={punto}
        onClick={(e) => {
          e.stopPropagation()
          onClick()
        }}
      >
        <sphereGeometry args={[seleccionada ? 0.017 : 0.012, 16, 12]} />
        <meshBasicMaterial color={medida || seleccionada ? color : '#ffffff'} />
      </mesh>
      {!medida && !seleccionada && (
        <mesh position={punto}>
          <ringGeometry args={[0.012, 0.016, 20]} />
          <meshBasicMaterial color="#8b929b" side={THREE.DoubleSide} />
        </mesh>
      )}
      {torso && (etiqueta || seleccionada || hover) && (
        <Line
          points={[punto, posEtiqueta]}
          color={seleccionada ? '#e5391c' : '#8b929b'}
          lineWidth={1}
          transparent
          opacity={0.8}
        />
      )}
      {(etiqueta || seleccionada || hover) && (
        <Html position={posEtiqueta} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow ${
              seleccionada
                ? 'border-[#e5391c] bg-[#e5391c] text-white'
                : 'border-border bg-surface text-foreground'
            }`}
          >
            {nombre}
            {etiqueta ? ` · ${etiqueta}` : ''}
          </div>
        </Html>
      )}
    </group>
  )
}

// ───────────────────────── Cámara ─────────────────────────
function Camara({
  vista,
  alturaM,
  enfoqueY,
}: {
  vista: VistaId
  alturaM: number
  enfoqueY: number | null
}) {
  const { camera, size } = useThree()
  const controles = useRef<OrbitControlsImpl>(null)
  const destino = useRef<THREE.Vector3 | null>(null)
  const objetivoY = useRef(alturaM * 0.52)

  const distancia = useMemo(() => {
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    const aspecto = size.width / Math.max(1, size.height)
    return Math.max((alturaM * 0.66) / tan, 0.74 / (tan * aspecto))
  }, [alturaM, size.width, size.height])

  // Vista predefinida: gira la cámara suavemente conservando la distancia actual al centro
  useEffect(() => {
    const t = controles.current?.target ?? new THREE.Vector3(0, alturaM * 0.52, 0)
    const d = DIRECCION_VISTA[vista]
    destino.current = new THREE.Vector3(...d)
      .normalize()
      .multiplyScalar(distancia)
      .add(new THREE.Vector3(0, t.y, 0))
  }, [vista, distancia, alturaM])

  // Enfoque suave hacia la altura de la región seleccionada
  useEffect(() => {
    objetivoY.current = enfoqueY ?? alturaM * 0.52
  }, [enfoqueY, alturaM])

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 6)
    const c = controles.current
    if (!c) return
    c.target.y += (objetivoY.current - c.target.y) * k
    if (destino.current) {
      camera.position.lerp(destino.current, k)
      if (camera.position.distanceTo(destino.current) < 0.01) destino.current = null
    }
    c.update()
  })

  return (
    <OrbitControls
      ref={controles as never}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.09}
      minDistance={0.7}
      maxDistance={4.5}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI - 0.35}
      target={[0, alturaM * 0.52, 0]}
      onStart={() => {
        destino.current = null
      }}
    />
  )
}

// ───────────────────────── Escena ─────────────────────────
function Escena(props: AvatarCanvasProps) {
  const gltf = useGLTF(urlAvatar(props.sexo))
  const avatar = useMemo(() => extraerAvatar(gltf.scene), [gltf.scene])

  const salida: SalidaMotor = useMemo(
    () =>
      resolverAvatar(avatar.datos, {
        valoresCm: props.actual.valoresCm,
        estaturaCm: props.actual.estaturaCm,
        imc: props.actual.imc,
      }),
    [avatar, props.actual],
  )
  const salidaCmp = useMemo(
    () =>
      props.comparar
        ? resolverAvatar(avatar.datos, {
            valoresCm: props.comparar.valoresCm,
            estaturaCm: props.comparar.estaturaCm,
            imc: props.comparar.imc,
          })
        : null,
    [avatar, props.comparar],
  )

  const { onFueraDeRango } = props
  useEffect(() => onFueraDeRango?.(salida.fueraDeRango), [salida, onFueraDeRango])

  const [hover, setHover] = useState<RegionId | null>(null)
  const alturaM = avatar.datos.alturaM
  const escala = salida.escala
  const ojos = useMemo(() => avatar.ojos?.clone(), [avatar])

  const regionEnClic = (e: ThreeEvent<MouseEvent | PointerEvent>) => {
    const local = (e.eventObject as THREE.Object3D).worldToLocal(e.point.clone())
    return regionMasCercana([local.x, local.y, local.z], salida.contornos)
  }

  const enfoqueY =
    props.seleccion && salida.contornos[props.seleccion]
      ? salida.contornos[props.seleccion]!.puntos[0][1] * escala
      : null

  return (
    <>
      <ambientLight intensity={0.28} />
      <directionalLight
        position={[1.8, 3.4, 2.8]}
        intensity={2.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-1.4}
        shadow-camera-right={1.4}
        shadow-camera-top={2.4}
        shadow-camera-bottom={-0.4}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-3, 2, -2.2]} intensity={1} color="#cfe0ff" />
      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={3.2}
            position={[0, 4, -5]}
            scale={[12, 6, 1]}
            color="#ffffff"
          />
          <Lightformer
            form="rect"
            intensity={1.6}
            position={[-5, 1, 1]}
            scale={[4, 6, 1]}
            color="#ffe9dc"
          />
          <Lightformer
            form="rect"
            intensity={1.2}
            position={[5, 2, 2]}
            scale={[4, 6, 1]}
            color="#dbe7ff"
          />
        </group>
      </Environment>
      <ContactShadows position={[0, 0.002, 0]} opacity={0.45} scale={4} blur={2.6} far={1.3} />

      <group scale={escala}>
        <Cuerpo
          avatar={avatar}
          pos={salida.pos}
          tono={props.tono}
          onClick={(e) => {
            e.stopPropagation()
            props.onSeleccion(regionEnClic(e))
          }}
          onMover={(e) => {
            const r = regionEnClic(e)
            if (r !== hover) setHover(r)
            document.body.style.cursor = r ? 'pointer' : 'auto'
          }}
          onSalir={() => {
            setHover(null)
            document.body.style.cursor = 'auto'
          }}
        />
        {ojos && <primitive object={ojos} />}
        {salidaCmp && <Cuerpo avatar={avatar} pos={salidaCmp.pos} fantasma tono={props.tono} />}

        {REGIONES.map((r) => {
          const c = salida.contornos[r.id]
          if (!c) return null
          const medida = props.medidos.has(r.id)
          const v = props.valoresEtiqueta[r.id]
          return (
            <Cinta
              key={r.id}
              id={r.id}
              lado={LADOS_TRONCO[r.id] ?? 1}
              contorno={c}
              seleccionada={props.seleccion === r.id}
              hover={hover === r.id}
              medida={medida}
              oscuro={props.oscuro}
              etiqueta={
                props.etiquetas && v != null ? `${String(v).replace('.', ',')} cm` : undefined
              }
              onClick={() => props.onSeleccion(r.id)}
            />
          )
        })}
      </group>
      <Camara vista={props.vista} alturaM={alturaM * escala} enfoqueY={enfoqueY} />
    </>
  )
}

function Cargando() {
  return (
    <Html center>
      <div
        role="status"
        className="flex items-center gap-2 whitespace-nowrap rounded-full border bg-surface px-3 py-1.5 text-xs font-semibold shadow"
      >
        <span className="size-3 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
        Cargando modelo 3D…
      </div>
    </Html>
  )
}

export default function AvatarCanvas(props: AvatarCanvasProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ fov: FOV, near: 0.05, far: 30, position: [0, 0.9, 3.4] }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
      }}
      onPointerMissed={() => props.onSeleccion(null)}
      aria-label="Modelo 3D del cuerpo humano. Arrastra para girar, rueda para acercar."
    >
      <Suspense fallback={<Cargando />}>
        <Escena {...props} />
      </Suspense>
    </Canvas>
  )
}

useGLTF.preload(urlAvatar('hombre'))
