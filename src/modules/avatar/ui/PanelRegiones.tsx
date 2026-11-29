import { ArrowDown, ArrowUp, Check, Equal } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { formatNum } from '@/shared/utils/format'
import { cambio } from '../data/medidas'
import { GRUPOS, REGIONES, type GrupoRegion, type RegionId } from '../data/regiones'

interface Props {
  seleccion: RegionId | null
  onSeleccion: (id: RegionId) => void
  /** Valor registrado en la evaluación activa */
  valores: Partial<Record<RegionId, number>>
  /** Valor en la fecha de comparación */
  comparados?: Partial<Record<RegionId, number>>
  /** Regiones con un borrador sin guardar */
  borradores: ReadonlySet<RegionId>
}

/** Lista lateral de las 14 medidas. Las zonas sin datos se distinguen de las medidas. */
export function PanelRegiones({ seleccion, onSeleccion, valores, comparados, borradores }: Props) {
  const total = REGIONES.filter((r) => valores[r.id] != null).length
  return (
    <section aria-labelledby="av-lista" className="rounded-lg border bg-surface">
      <div className="flex items-baseline justify-between border-b px-4 py-2.5">
        <h3 id="av-lista" className="font-display text-xl font-semibold uppercase">
          Medidas
        </h3>
        <p className="text-xs font-semibold text-muted-foreground">
          <span className="num text-base text-foreground">{total}</span> de {REGIONES.length}{' '}
          registradas
        </p>
      </div>
      <div className="max-h-[26rem] overflow-y-auto">
        {(Object.keys(GRUPOS) as GrupoRegion[]).map((g) => (
          <div key={g}>
            <p className="sticky top-0 bg-muted/80 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground backdrop-blur">
              {GRUPOS[g]}
            </p>
            <ul>
              {REGIONES.filter((r) => r.grupo === g).map((r) => {
                const v = valores[r.id]
                const c = cambio(comparados?.[r.id], v)
                const activa = seleccion === r.id
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      aria-pressed={activa}
                      onClick={() => onSeleccion(r.id)}
                      className={cn(
                        'flex min-h-12 w-full items-center gap-3 border-l-4 px-3 py-2 text-left hover:bg-muted/60',
                        activa ? 'border-accent bg-muted' : 'border-transparent',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'grid size-5 shrink-0 place-items-center rounded-full',
                          v != null
                            ? 'bg-foreground text-background'
                            : 'border-2 border-dashed border-muted-foreground/60',
                        )}
                      >
                        {v != null && <Check className="size-3" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{r.nombre}</span>
                        <span className="block text-xs text-muted-foreground">
                          {v != null ? 'Registrada' : 'Sin datos'}
                          {borradores.has(r.id) && ' · cambios sin guardar'}
                        </span>
                      </span>
                      {c && (
                        <span
                          className="num flex items-center gap-0.5 text-sm text-muted-foreground"
                          title="Cambio respecto a la fecha de comparación"
                        >
                          {c.direccion === 'sube' ? (
                            <ArrowUp className="size-3" aria-hidden />
                          ) : c.direccion === 'baja' ? (
                            <ArrowDown className="size-3" aria-hidden />
                          ) : (
                            <Equal className="size-3" aria-hidden />
                          )}
                          {c.direccion !== 'igual' && formatNum(Math.abs(c.delta))}
                        </span>
                      )}
                      <span className="num w-16 text-right text-xl">
                        {v != null ? formatNum(v) : '—'}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
      <p className="border-t px-4 py-2 text-[11px] text-muted-foreground">
        Valores en centímetros. Las flechas muestran el cambio frente a la fecha de comparación, sin
        valorar si es bueno o malo.
      </p>
    </section>
  )
}
