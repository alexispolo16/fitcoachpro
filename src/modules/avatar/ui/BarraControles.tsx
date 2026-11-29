import { Eye, EyeOff } from 'lucide-react'
import { Label } from '@/shared/components/ui/label'
import { Input, Select } from '@/shared/components/ui/input'
import { cn } from '@/shared/utils/cn'
import { formatFecha, hoyISO } from '@/shared/utils/format'
import { TONOS_PIEL, VISTAS, type TonoId, type VistaId } from '../scene/tipos'

interface Props {
  vista: VistaId
  onVista: (v: VistaId) => void
  /** Fechas con mediciones (más reciente primero) */
  fechas: string[]
  fecha: string
  onFecha: (f: string) => void
  /** Fecha de comparación ('' = sin comparar) */
  comparar: string
  onComparar: (f: string) => void
  etiquetas: boolean
  onEtiquetas: (v: boolean) => void
  tono: TonoId
  onTono: (t: TonoId) => void
  sexo: 'hombre' | 'mujer'
  editable: boolean
}

function Segmentos<T extends string>({
  etiqueta,
  valor,
  onChange,
  opciones,
}: {
  etiqueta: string
  valor: T
  onChange: (v: T) => void
  opciones: Array<[T, string]>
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
            'min-h-9 rounded px-2.5 text-sm font-semibold',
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

export function BarraControles(p: Props) {
  const esNueva = p.fecha !== '' && !p.fechas.includes(p.fecha)
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <Segmentos
          etiqueta="Vista del cuerpo"
          valor={p.vista}
          onChange={p.onVista}
          opciones={VISTAS.map((v) => [v.id, v.abreviatura])}
        />

        <div className="space-y-1.5">
          <Label htmlFor="av-fecha">Fecha de evaluación</Label>
          <div className="flex gap-2">
            <Select
              id="av-fecha"
              className="w-44"
              value={esNueva ? '__nueva' : p.fecha}
              onChange={(e) => p.onFecha(e.target.value === '__nueva' ? hoyISO() : e.target.value)}
            >
              {p.fechas.map((f) => (
                <option key={f} value={f}>
                  {formatFecha(f)}
                </option>
              ))}
              {p.editable && <option value="__nueva">Nueva evaluación…</option>}
            </Select>
            {esNueva && (
              <Input
                type="date"
                aria-label="Fecha de la nueva evaluación"
                className="w-40"
                max={hoyISO()}
                value={p.fecha}
                onChange={(e) => p.onFecha(e.target.value)}
              />
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="av-comparar">Comparar con</Label>
          <Select
            id="av-comparar"
            className="w-44"
            value={p.comparar}
            onChange={(e) => p.onComparar(e.target.value)}
          >
            <option value="">Sin comparar</option>
            {p.fechas
              .filter((f) => f !== p.fecha)
              .map((f) => (
                <option key={f} value={f}>
                  {formatFecha(f)}
                </option>
              ))}
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <p
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border bg-muted/50 px-3 text-sm"
          title="La figura se toma de la ficha del alumno"
        >
          <span className="text-muted-foreground">Figura:</span>
          <strong>{p.sexo === 'mujer' ? 'Mujer' : 'Hombre'}</strong>
        </p>
        <button
          type="button"
          aria-pressed={p.etiquetas}
          onClick={() => p.onEtiquetas(!p.etiquetas)}
          className="inline-flex min-h-9 items-center gap-2 rounded-md border bg-surface px-3 text-sm font-semibold hover:bg-muted"
        >
          {p.etiquetas ? (
            <Eye className="size-4" aria-hidden />
          ) : (
            <EyeOff className="size-4" aria-hidden />
          )}
          Etiquetas
        </button>
        <div role="radiogroup" aria-label="Tono de piel" className="flex items-center gap-1.5">
          {TONOS_PIEL.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={p.tono === t.id}
              aria-label={t.nombre}
              onClick={() => p.onTono(t.id)}
              style={{ background: t.muestra }}
              className={cn(
                'size-7 rounded-full border-2 border-surface ring-1 ring-border',
                p.tono === t.id && 'ring-2 ring-foreground',
              )}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
