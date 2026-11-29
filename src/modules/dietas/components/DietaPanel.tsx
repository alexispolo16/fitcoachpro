import { History, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Select } from '@/shared/components/ui/input'
import { formatFecha, formatMes } from '@/shared/utils/format'
import { useDietas } from '../hooks'
import { DietaView } from './DietaView'

export function DietaPanel({
  alumnoId,
  editable = true,
}: {
  alumnoId: string
  editable?: boolean
}) {
  const query = useDietas(alumnoId)
  const [mesSel, setMesSel] = useState<string>()
  const [versionSel, setVersionSel] = useState<string>()

  const meses = useMemo(
    () => [...new Set(query.data?.map((p) => p.mes))].sort().reverse(),
    [query.data],
  )
  const mes = mesSel ?? meses[0]
  const versiones = (query.data ?? [])
    .filter((p) => p.mes === mes)
    .sort((a, b) => b.version - a.version)
  const actual = versiones[0]
  const visible = versiones.find((v) => v.id === versionSel) ?? actual

  const nueva = editable && (
    <Button asChild variant="accent">
      <Link to={`/app/alumnos/${alumnoId}/dieta/nueva`}>
        <Plus className="size-4" /> {actual ? 'Nueva versión' : 'Crear plan'}
      </Link>
    </Button>
  )

  return (
    <DataState
      query={query}
      empty={
        <EmptyState
          title="Sin plan de alimentación"
          description={
            editable
              ? 'Crea el plan del mes con las comidas de cada día.'
              : 'Tu entrenador aún no cargó tu plan de alimentación.'
          }
          action={nueva || undefined}
        />
      }
    >
      {() => (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Select
                aria-label="Mes del plan"
                className="w-44"
                value={mes}
                onChange={(e) => {
                  setMesSel(e.target.value)
                  setVersionSel(undefined)
                }}
              >
                {meses.map((m) => (
                  <option key={m} value={m}>
                    {formatMes(m)}
                  </option>
                ))}
              </Select>
              {visible && (
                <Badge variant={visible === actual ? 'success' : 'warning'}>
                  Versión {visible.version}
                  {visible === actual ? ' · vigente' : ' · anterior'}
                </Badge>
              )}
            </div>
            {nueva}
          </div>

          {visible && (
            <>
              <p className="rounded-md bg-muted px-3 py-2 text-sm">
                <span className="font-semibold">Motivo:</span> {visible.motivoCambio}
              </p>
              <DietaView key={visible.id} plan={visible} />
            </>
          )}

          {versiones.length > 1 && (
            <section aria-labelledby="hist" className="rounded-lg border bg-surface">
              <h3
                id="hist"
                className="flex items-center gap-2 border-b px-4 py-2.5 text-sm font-semibold"
              >
                <History className="size-4" /> Historial de versiones
              </h3>
              <ul className="divide-y">
                {versiones.map((v) => (
                  <li key={v.id}>
                    <button
                      type="button"
                      onClick={() => setVersionSel(v.id)}
                      aria-pressed={v.id === visible?.id}
                      className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-2 text-left hover:bg-muted/50 aria-pressed:bg-muted"
                    >
                      <span>
                        <span className="num text-xl">v{v.version}</span>{' '}
                        <span className="text-sm text-muted-foreground">
                          · {formatFecha(v.creadoEn)}
                        </span>
                        <br />
                        <span className="text-sm">{v.motivoCambio}</span>
                      </span>
                      {v === actual && <Badge variant="success">Vigente</Badge>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </DataState>
  )
}
