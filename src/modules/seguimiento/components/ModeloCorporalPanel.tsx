import { Suspense, useState } from 'react'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { Label } from '@/shared/components/ui/label'
import { Select } from '@/shared/components/ui/input'
import { cn } from '@/shared/utils/cn'
import { formatFecha, formatNum } from '@/shared/utils/format'
import { categoriaIMC, diferencia } from '@/shared/utils/health'
import { useAlumno } from '@/modules/alumnos/hooks'
import { useMediciones } from '../hooks'
import { medidasDeModelo } from '../modelo'
import { CAMPOS_MEDIDA, type Medicion } from '../types'
import type { Capa3D } from './Cuerpo3D'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { CuerpoSilueta } from './CuerpoSilueta'

// Three.js pesa bastante: solo se descarga al abrir esta pestaña.
import { lazyConReintento } from '@/shared/utils/lazy'

const Cuerpo3D = lazyConReintento(() => import('./Cuerpo3D'))

type Vista = 'lado' | 'superpuesta'

function Segmentos<T extends string>({
  etiqueta,
  valor,
  onChange,
  opciones,
}: {
  etiqueta: string
  valor: T
  onChange: (v: T) => void
  opciones: ReadonlyArray<readonly [T, string]>
}) {
  return (
    <div role="group" aria-label={etiqueta} className="flex rounded-md border bg-surface p-0.5">
      {opciones.map(([v, label]) => (
        <button
          key={v}
          type="button"
          aria-pressed={valor === v}
          onClick={() => onChange(v)}
          className={cn(
            'min-h-9 rounded px-3 text-sm font-semibold',
            valor === v
              ? 'bg-foreground text-background'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function Ficha({ m, etiqueta }: { m: Medicion; etiqueta: string }) {
  return (
    <div className="mt-2 text-center">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {etiqueta} · {formatFecha(m.fecha)}
      </p>
      <p className="num text-4xl leading-none">
        {formatNum(m.pesoKg)}
        <span className="ml-1 text-base font-medium text-muted-foreground">kg</span>
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        IMC {m.imc} · {categoriaIMC(m.imc)}
      </p>
    </div>
  )
}

/**
 * Modelo corporal: la silueta se ajusta al peso, la estatura y las medidas de cada control.
 * Permite ver un control, compararlo con otro lado a lado o superpuesto.
 */
export function ModeloCorporalPanel({ alumnoId }: { alumnoId: string }) {
  const query = useMediciones(alumnoId)
  const [vista, setVista] = useState<Vista>('lado')
  const [dim, setDim] = useState<'3d' | '2d'>('3d')
  const [capa, setCapa] = useState<Capa3D>('musculos')
  const alumno = useAlumno(alumnoId)
  const sexo = alumno.data?.sexo ?? 'hombre' // siempre el de la ficha del alumno
  const [antesId, setAntesId] = useState<string>()
  const [ahoraId, setAhoraId] = useState<string>()

  return (
    <DataState
      query={query}
      empty={
        <EmptyState
          title="Aún no hay modelo corporal"
          description="Se genera con la primera medición: peso, estatura y medidas."
        />
      }
    >
      {(todas) => {
        const ahora = todas.find((m) => m.id === ahoraId) ?? todas[todas.length - 1]
        const antes = todas.find((m) => m.id === antesId) ?? todas[0]
        const comparable = todas.length >= 2 && antes.id !== ahora.id
        const modeloAhora = medidasDeModelo(ahora)
        const filas = comparable
          ? CAMPOS_MEDIDA.filter((c) => c.key !== 'grasaPct').map((c) => ({
              ...c,
              d: diferencia(
                medidasDeModelo(ahora).c[c.key as keyof typeof modeloAhora.c],
                medidasDeModelo(antes).c[c.key as keyof typeof modeloAhora.c],
              ),
            }))
          : []

        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="mc-antes">Antes</Label>
                  <Select
                    id="mc-antes"
                    className="w-52"
                    value={antes.id}
                    onChange={(e) => setAntesId(e.target.value)}
                  >
                    {todas.map((m) => (
                      <option key={m.id} value={m.id}>
                        {formatFecha(m.fecha)} · {formatNum(m.pesoKg)} kg
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mc-ahora">Ahora</Label>
                  <Select
                    id="mc-ahora"
                    className="w-52"
                    value={ahora.id}
                    onChange={(e) => setAhoraId(e.target.value)}
                  >
                    {todas.map((m) => (
                      <option key={m.id} value={m.id}>
                        {formatFecha(m.fecha)} · {formatNum(m.pesoKg)} kg
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <div
                  role="group"
                  aria-label="Dimensión"
                  className="flex rounded-md border bg-surface p-0.5"
                >
                  {(['3d', '2d'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={dim === d}
                      onClick={() => setDim(d)}
                      className={cn(
                        'min-h-9 rounded px-3 text-sm font-semibold uppercase',
                        dim === d
                          ? 'bg-foreground text-background'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                <div
                  role="group"
                  aria-label="Tipo de vista"
                  className="flex rounded-md border bg-surface p-0.5"
                >
                  {(
                    [
                      ['lado', 'Lado a lado'],
                      ['superpuesta', 'Superpuesta'],
                    ] as const
                  ).map(([v, label]) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={vista === v}
                      onClick={() => setVista(v)}
                      className={cn(
                        'min-h-9 rounded px-3 text-sm font-semibold',
                        vista === v
                          ? 'bg-foreground text-background'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-lg border bg-surface p-4">
              {dim === '3d' ? (
                <>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <Segmentos
                      etiqueta="Capas"
                      valor={capa}
                      onChange={setCapa}
                      opciones={[
                        ['musculos', 'Músculos'],
                        ['grasa', 'Músculos + grasa'],
                        ['piel', 'Piel'],
                      ]}
                    />
                    <p className="text-sm text-muted-foreground">
                      Figura:{' '}
                      <strong className="text-foreground">
                        {sexo === 'mujer' ? 'Mujer' : 'Hombre'}
                      </strong>{' '}
                      (según la ficha)
                    </p>
                  </div>
                  <Suspense fallback={<Skeleton className="h-[34rem] w-full" />}>
                    <Cuerpo3D
                      ahora={ahora}
                      antes={comparable ? antes : undefined}
                      modo={comparable ? vista : 'solo'}
                      sexo={sexo}
                      capa={capa}
                      className="mx-auto w-full"
                    />
                  </Suspense>
                  <div
                    className={cn(
                      'mt-1 grid gap-2',
                      comparable && vista === 'lado' && 'grid-cols-2',
                    )}
                  >
                    {comparable && vista === 'lado' && <Ficha m={antes} etiqueta="Antes" />}
                    <Ficha m={ahora} etiqueta="Ahora" />
                  </div>
                  {comparable && vista === 'superpuesta' && (
                    <p className="mt-2 text-center text-xs text-muted-foreground">
                      La silueta gris translúcida es el «antes» ({formatFecha(antes.fecha)} ·{' '}
                      {formatNum(antes.pesoKg)} kg): se ve dónde el cuerpo era más ancho.
                    </p>
                  )}
                </>
              ) : vista === 'lado' || !comparable ? (
                <div className={cn('grid gap-4', comparable && 'md:grid-cols-2')}>
                  {comparable && (
                    <figure>
                      <CuerpoSilueta
                        medicion={antes}
                        tono="neutro"
                        className="mx-auto max-h-[34rem] w-full"
                      />
                      <Ficha m={antes} etiqueta="Antes" />
                    </figure>
                  )}
                  <figure>
                    <CuerpoSilueta medicion={ahora} className="mx-auto max-h-[34rem] w-full" />
                    <Ficha m={ahora} etiqueta="Ahora" />
                  </figure>
                </div>
              ) : (
                <figure className="mx-auto max-w-md">
                  <CuerpoSilueta
                    medicion={ahora}
                    referencia={antes}
                    className="mx-auto max-h-[34rem] w-full"
                  />
                  <figcaption className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <span className="size-3 rounded-sm bg-accent" /> Ahora ·{' '}
                      {formatFecha(ahora.fecha)} · {formatNum(ahora.pesoKg)} kg
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-0 w-4 border-t-2 border-dashed border-foreground/60" />{' '}
                      Antes · {formatFecha(antes.fecha)} · {formatNum(antes.pesoKg)} kg
                    </span>
                  </figcaption>
                </figure>
              )}
            </div>

            {comparable && (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {[
                  {
                    key: 'pesoKg',
                    label: 'Peso',
                    d: diferencia(ahora.pesoKg, antes.pesoKg),
                    unit: 'kg',
                  },
                  ...filas.map((f) => ({ key: f.key, label: f.label, d: f.d, unit: 'cm' })),
                ].map((f) => (
                  <li
                    key={f.key}
                    className="flex items-baseline justify-between gap-2 rounded-md border bg-surface px-3 py-2 text-sm"
                  >
                    <span className="truncate text-muted-foreground">{f.label}</span>
                    <span className="num text-lg">
                      {f.d == null
                        ? '—'
                        : f.d === 0
                          ? '='
                          : `${f.d > 0 ? '+' : '−'}${formatNum(Math.abs(f.d))} ${f.unit}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <p className="text-xs text-muted-foreground">
              Modelo ilustrativo hecho a partir de las medidas registradas.
              {modeloAhora.estimadas.length > 0 &&
                ` Las medidas marcadas con * no se registraron y se estiman con el IMC.`}
            </p>
          </div>
        )
      }}
    </DataState>
  )
}
