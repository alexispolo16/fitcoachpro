import { Info } from 'lucide-react'
import { Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useAlumno } from '@/modules/alumnos/hooks'
import { useActualizarMedicion, useCrearMedicion, useMediciones } from '@/modules/seguimiento/hooks'
import type { MedicionInput } from '@/modules/seguimiento/types'
import { errorMessage } from '@/shared/api/client'
import { ErrorState, ListSkeleton } from '@/shared/components/DataState'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { hoyISO } from '@/shared/utils/format'
import { historial, proponerGuardado, valoresDe } from '../data/medidas'
import { REGION_POR_ID, REGIONES, type RegionId } from '../data/regiones'
import type { PerfilCorporal } from '../scene/AvatarCanvas'
import type { TonoId, VistaId } from '../scene/tipos'
import { BarraControles } from './BarraControles'
import { DetalleRegion } from './DetalleRegion'
import { LimiteErrores } from './LimiteErrores'
import { PanelRegiones } from './PanelRegiones'

// Three.js y el GLB solo se descargan al abrir esta pestaña.
import { lazyConReintento } from '@/shared/utils/lazy'

const AvatarCanvas = lazyConReintento(() => import('../scene/AvatarCanvas'))

function useModoOscuro() {
  const [oscuro, setOscuro] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    const o = new MutationObserver(() =>
      setOscuro(document.documentElement.classList.contains('dark')),
    )
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => o.disconnect()
  }, [])
  return oscuro
}

const aNumero = (t: string) => Number(t.replace(',', '.'))

interface Props {
  alumnoId: string
  /** El entrenador registra y edita; el alumno solo consulta */
  editable?: boolean
}

export default function AvatarMedidas({ alumnoId, editable = true }: Props) {
  const alumno = useAlumno(alumnoId)
  const query = useMediciones(alumnoId)
  const crear = useCrearMedicion(alumnoId)
  const actualizar = useActualizarMedicion()
  const oscuro = useModoOscuro()

  // Estado de la vista: vive aquí para no perderse al cambiar de vista, fecha o selección
  const [seleccion, setSeleccion] = useState<RegionId | null>(null)
  const [vista, setVista] = useState<VistaId>('frontal')
  const [fechaSel, setFechaSel] = useState<string>()
  const [comparar, setComparar] = useState('')
  const [borradores, setBorradores] = useState<Partial<Record<RegionId, string>>>({})
  const [etiquetas, setEtiquetas] = useState(false)
  const [tono, setTono] = useState<TonoId>('media')
  const [fuera, setFuera] = useState<RegionId[]>([])

  const mediciones = useMemo(() => query.data ?? [], [query.data])
  const fechas = useMemo(
    () => [...mediciones].map((m) => m.fecha).sort((a, b) => b.localeCompare(a)),
    [mediciones],
  )
  const fecha = fechaSel ?? fechas[0] ?? hoyISO()
  const medActual = mediciones.find((m) => m.fecha === fecha)
  const medCmp = comparar ? mediciones.find((m) => m.fecha === comparar) : undefined
  // La figura sale siempre de la ficha del alumno: hombre → modelo masculino, mujer → femenino
  const sexo = alumno.data?.sexo ?? 'hombre'
  const sinSexo = !!alumno.data && !alumno.data.sexo

  // Peso y estatura de referencia para la forma general (la evaluación activa o la más reciente anterior)
  const referencia =
    medActual ??
    [...mediciones].filter((m) => m.fecha <= fecha).pop() ??
    mediciones[mediciones.length - 1]

  const guardados = useMemo(() => valoresDe(medActual), [medActual])
  const valoresCm = useMemo(() => {
    const v = { ...guardados }
    for (const [id, t] of Object.entries(borradores) as Array<[RegionId, string]>) {
      const n = aNumero(t)
      const r = REGION_POR_ID[id]
      if (Number.isFinite(n) && n >= r.rango[0] && n <= r.rango[1]) v[id] = n
    }
    return v
  }, [guardados, borradores])
  const valoresDiferidos = useDeferredValue(valoresCm)

  const actualPerfil: PerfilCorporal = useMemo(
    () => ({
      valoresCm: valoresDiferidos,
      estaturaCm: referencia?.estaturaCm ?? (sexo === 'mujer' ? 160 : 173),
      imc: referencia?.imc,
    }),
    [valoresDiferidos, referencia, sexo],
  )
  const compararPerfil: PerfilCorporal | undefined = useMemo(
    () =>
      medCmp
        ? { valoresCm: valoresDe(medCmp), estaturaCm: medCmp.estaturaCm, imc: medCmp.imc }
        : undefined,
    [medCmp],
  )
  const medidos = useMemo(() => new Set(Object.keys(guardados) as RegionId[]), [guardados])
  const borradoresActivos = useMemo(
    () =>
      new Set(
        (Object.entries(borradores) as Array<[RegionId, string]>)
          .filter(
            ([id, t]) =>
              t !== (guardados[id] != null ? String(guardados[id]).replace('.', ',') : ''),
          )
          .map(([id]) => id),
      ),
    [borradores, guardados],
  )

  const region = seleccion ? REGION_POR_ID[seleccion] : null
  const guardar = (valor: number) => {
    if (!region) return
    const prop = proponerGuardado(mediciones, fecha)
    const alTerminar = {
      onSuccess: () => {
        toast.success(`${region.nombre}: ${String(valor).replace('.', ',')} cm guardado`)
        setBorradores((b) => Object.fromEntries(Object.entries(b).filter(([k]) => k !== region.id)))
        setFechaSel(fecha)
      },
      onError: (e: unknown) => toast.error(errorMessage(e)),
    }
    if (prop.accion === 'imposible') {
      toast.error(prop.motivo)
      return
    }
    if (prop.accion === 'actualizar') {
      actualizar.mutate({ id: prop.medicionId!, patch: { [region.campo]: valor } }, alTerminar)
    } else {
      crear.mutate({ fecha, ...prop.base!, [region.campo]: valor } as MedicionInput, alTerminar)
    }
  }

  if (query.isLoading) return <ListSkeleton rows={4} />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />

  return (
    <div className="space-y-4">
      {mediciones.length === 0 && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          Aún no hay mediciones.{' '}
          {editable
            ? 'Registra primero el peso y la estatura en la pestaña Medidas; después podrás anotar cada circunferencia aquí.'
            : 'Tu entrenador registrará aquí tus medidas.'}
        </p>
      )}

      {sinSexo && (
        <p
          role="status"
          className="flex flex-wrap items-start gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          <span>
            La ficha de este alumno no indica el sexo; se muestra la figura masculina por defecto.
            {editable ? (
              <>
                {' '}
                <Link to={`/app/alumnos/${alumnoId}/editar`} className="font-semibold underline">
                  Indícalo en la ficha
                </Link>
                .
              </>
            ) : (
              ' Pídele a tu entrenador que lo complete.'
            )}
          </span>
        </p>
      )}

      <BarraControles
        vista={vista}
        onVista={setVista}
        fechas={fechas}
        fecha={fecha}
        onFecha={(f) => {
          setFechaSel(f)
          if (f === comparar) setComparar('')
        }}
        comparar={comparar}
        onComparar={setComparar}
        etiquetas={etiquetas}
        onEtiquetas={setEtiquetas}
        tono={tono}
        onTono={setTono}
        sexo={sexo}
        editable={editable}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="flex h-[66dvh] min-h-[28rem] flex-col overflow-hidden rounded-lg border bg-surface lg:sticky lg:top-4 lg:h-[44rem]">
          <div className="relative min-h-0 flex-1">
            <LimiteErrores>
              <Suspense fallback={<Skeleton className="size-full rounded-none" />}>
                <AvatarCanvas
                  sexo={sexo}
                  actual={actualPerfil}
                  comparar={compararPerfil}
                  seleccion={seleccion}
                  onSeleccion={setSeleccion}
                  medidos={medidos}
                  vista={vista}
                  etiquetas={etiquetas}
                  tono={tono}
                  oscuro={oscuro}
                  valoresEtiqueta={valoresCm}
                  onFueraDeRango={setFuera}
                />
              </Suspense>
            </LimiteErrores>
            <p className="pointer-events-none absolute left-3 top-2 text-[11px] text-muted-foreground">
              Arrastra para girar · rueda o pellizco para acercar · toca una cinta para elegirla
            </p>
          </div>
          <p className="border-t px-3 py-1.5 text-[11px] text-muted-foreground">
            Avatar ilustrativo (MakeHuman, CC0). Las medidas son las que registra el entrenador; el
            modelo no mide el cuerpo real.
          </p>
        </div>

        <div className="space-y-4">
          <DetalleRegion
            region={region}
            fecha={fecha}
            guardado={region ? guardados[region.id] : undefined}
            borrador={region ? borradores[region.id] : undefined}
            onBorrador={(t) =>
              region &&
              setBorradores((b) =>
                t === undefined
                  ? Object.fromEntries(Object.entries(b).filter(([k]) => k !== region.id))
                  : { ...b, [region.id]: t },
              )
            }
            historial={region ? historial(mediciones, region) : []}
            comparado={region && medCmp ? valoresDe(medCmp)[region.id] : undefined}
            fechaComparar={medCmp?.fecha}
            editable={editable}
            guardando={crear.isPending || actualizar.isPending}
            onGuardar={guardar}
            fueraDeRango={!!region && fuera.includes(region.id)}
          />
          <PanelRegiones
            seleccion={seleccion}
            onSeleccion={setSeleccion}
            valores={valoresCm}
            comparados={medCmp ? valoresDe(medCmp) : undefined}
            borradores={borradoresActivos}
          />
          {fuera.length > 0 && (
            <p role="status" className="text-xs text-warning">
              El modelo no alcanza con exactitud:{' '}
              {fuera.map((id) => REGION_POR_ID[id].nombre).join(', ')}. Se muestra el límite más
              cercano.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export { REGIONES }
