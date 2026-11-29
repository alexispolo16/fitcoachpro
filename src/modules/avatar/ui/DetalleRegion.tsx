import { ArrowDown, ArrowUp, Equal, Info, Ruler } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { formatFecha, formatNum } from '@/shared/utils/format'
import { cambio, type PuntoHistorial } from '../data/medidas'
import { GRUPOS, type RegionMedida } from '../data/regiones'

interface Props {
  region: RegionMedida | null
  fecha: string
  /** Valor guardado en la fecha activa */
  guardado?: number
  /** Texto que el usuario está escribiendo (sin guardar) */
  borrador: string | undefined
  onBorrador: (texto: string | undefined) => void
  historial: PuntoHistorial[]
  /** Valor en la fecha de comparación */
  comparado?: number
  fechaComparar?: string
  editable: boolean
  guardando: boolean
  onGuardar: (valor: number) => void
  fueraDeRango: boolean
}

const aNumero = (t: string) => Number(t.replace(',', '.'))

export function DetalleRegion(p: Props) {
  const r = p.region
  const [verComo, setVerComo] = useState(true)
  useEffect(() => setVerComo(true), [r?.id])

  if (!r) {
    return (
      <section className="rounded-lg border border-dashed bg-surface p-6 text-center">
        <Ruler className="mx-auto size-7 text-muted-foreground" aria-hidden />
        <p className="mt-2 font-display text-xl font-semibold">Elige una zona del cuerpo</p>
        <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">
          Toca una cinta sobre el modelo o una medida de la lista para ver cómo medirla, registrar
          el valor y consultar su historial.
        </p>
      </section>
    )
  }

  const texto = p.borrador ?? (p.guardado != null ? String(p.guardado).replace('.', ',') : '')
  const valor = aNumero(texto)
  const valido =
    texto.trim() !== '' && Number.isFinite(valor) && valor >= r.rango[0] && valor <= r.rango[1]
  const error =
    texto.trim() !== '' && !valido
      ? `Escribe un valor entre ${r.rango[0]} y ${r.rango[1]} cm.`
      : undefined
  const sinCambios = valido && p.guardado != null && valor === p.guardado
  const c = cambio(p.comparado, p.guardado)

  return (
    <section aria-labelledby="av-detalle" className="rounded-lg border bg-surface">
      <div className="border-b px-4 py-3">
        <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          {GRUPOS[r.grupo]}
        </p>
        <h3 id="av-detalle" className="font-display text-3xl font-bold uppercase leading-none">
          {r.nombre}
        </h3>
      </div>

      <div className="space-y-4 p-4">
        <div>
          <button
            type="button"
            onClick={() => setVerComo((v) => !v)}
            aria-expanded={verComo}
            className="flex w-full items-center gap-2 text-left text-sm font-semibold"
          >
            <Info className="size-4 text-accent" aria-hidden /> Cómo medir
            <span className="ml-auto text-xs font-medium text-muted-foreground">
              {verComo ? 'Ocultar' : 'Ver'}
            </span>
          </button>
          {verComo && (
            <dl className="mt-2 space-y-2 rounded-md bg-muted/60 p-3 text-sm">
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  Región anatómica
                </dt>
                <dd>{r.anatomia}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  Punto de medición
                </dt>
                <dd>{r.punto}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  Cómo colocar la cinta
                </dt>
                <dd>{r.procedimiento}</dd>
              </div>
            </dl>
          )}
        </div>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (valido && p.editable) p.onGuardar(valor)
          }}
          className="space-y-2"
        >
          <Label htmlFor="av-valor">Valor (cm) · evaluación del {formatFecha(p.fecha)}</Label>
          <div className="flex gap-2">
            <Input
              id="av-valor"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="Ej. 82,5"
              disabled={!p.editable}
              aria-invalid={!!error}
              aria-describedby={error ? 'av-error' : undefined}
              value={texto}
              onChange={(e) => p.onBorrador(e.target.value)}
              className="num text-lg"
            />
            {p.editable && (
              <Button
                type="submit"
                variant="accent"
                disabled={!valido || sinCambios || p.guardando}
              >
                {p.guardando ? 'Guardando…' : p.guardado != null ? 'Actualizar' : 'Guardar'}
              </Button>
            )}
          </div>
          {error && (
            <p id="av-error" role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          )}
          {p.borrador !== undefined &&
            p.borrador !== (p.guardado != null ? String(p.guardado).replace('.', ',') : '') && (
              <button
                type="button"
                onClick={() => p.onBorrador(undefined)}
                className="text-xs font-semibold underline"
              >
                Descartar cambios
              </button>
            )}
          {p.fueraDeRango && valido && (
            <p role="status" className="text-xs text-warning">
              El modelo 3D no puede reproducir este valor con exactitud; se muestra el límite más
              cercano. El dato guardado es el que escribes.
            </p>
          )}
        </form>

        {p.fechaComparar && (
          <div className="rounded-md border p-3 text-sm">
            <p className="text-xs font-semibold text-muted-foreground">
              Comparación con el {formatFecha(p.fechaComparar)}
            </p>
            {p.comparado != null && p.guardado != null && c ? (
              <p className="mt-1 flex items-baseline gap-3">
                <span className="num text-xl">{formatNum(p.comparado)}</span>
                <span aria-hidden>→</span>
                <span className="num text-xl">{formatNum(p.guardado)}</span>
                <span className="num ml-auto inline-flex items-center gap-1 text-lg">
                  {c.direccion === 'sube' ? (
                    <ArrowUp className="size-4" aria-hidden />
                  ) : c.direccion === 'baja' ? (
                    <ArrowDown className="size-4" aria-hidden />
                  ) : (
                    <Equal className="size-4" aria-hidden />
                  )}
                  {c.direccion === 'igual'
                    ? 'sin cambio'
                    : `${c.delta > 0 ? '+' : '−'}${formatNum(Math.abs(c.delta))} cm`}
                </span>
              </p>
            ) : (
              <p className="mt-1 text-muted-foreground">
                Falta el valor en alguna de las dos fechas.
              </p>
            )}
          </div>
        )}

        <div>
          <h4 className="mb-1.5 text-sm font-semibold">Historial</h4>
          {p.historial.length === 0 ? (
            <p className="rounded-md border border-dashed p-3 text-center text-sm text-muted-foreground">
              Aún no hay valores registrados para esta medida.
            </p>
          ) : (
            <ul className="divide-y rounded-md border">
              {p.historial.map((h, i) => {
                const ant = p.historial[i + 1]
                const d = cambio(ant?.valor, h.valor)
                return (
                  <li key={h.medicionId} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <span className="num text-base">{formatFecha(h.fecha)}</span>
                    <span className="num ml-auto text-xl">{formatNum(h.valor)} cm</span>
                    <span className="num w-16 text-right text-sm text-muted-foreground">
                      {d
                        ? d.direccion === 'igual'
                          ? '='
                          : `${d.delta > 0 ? '+' : '−'}${formatNum(Math.abs(d.delta))}`
                        : '—'}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
