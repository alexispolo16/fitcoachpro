import { Trash2, TrendingUp } from 'lucide-react'
import { ProgressBar } from '@/shared/components/ProgressBar'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { formatFecha, formatNum } from '@/shared/utils/format'
import { estadoReto, progresoReto } from '../utils'
import type { Reto } from '../types'

const ESTADO = {
  cumplido: { label: 'Cumplido', variant: 'success' as const },
  en_curso: { label: 'En curso', variant: 'default' as const },
  vencido: { label: 'Vencido', variant: 'danger' as const },
}

interface Props {
  reto: Reto
  alumnoNombre?: string
  onProgreso?: (r: Reto) => void
  onEliminar?: (r: Reto) => void
}

export function RetoCard({ reto, alumnoNombre, onProgreso, onEliminar }: Props) {
  const estado = estadoReto(reto)
  const pct = progresoReto(reto)
  return (
    <li className="rounded-lg border bg-surface p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {alumnoNombre && (
            <p className="text-xs font-semibold text-muted-foreground">{alumnoNombre}</p>
          )}
          <h3 className="font-display text-xl font-semibold leading-tight">{reto.titulo}</h3>
        </div>
        <Badge variant={ESTADO[estado].variant}>{ESTADO[estado].label}</Badge>
      </div>
      <p className="num mt-3 text-4xl leading-none">
        {formatNum(reto.valorActual)}
        <span className="text-lg font-medium text-muted-foreground">
          {' '}
          / {formatNum(reto.valorMeta)} {reto.metrica}
        </span>
      </p>
      <div className="mt-3">
        <ProgressBar value={pct} label={`Progreso de ${reto.titulo}`} />
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Límite: {formatFecha(reto.fechaLimite)}</p>
        <div className="flex gap-1">
          {onProgreso && estado !== 'cumplido' && (
            <Button size="sm" variant="outline" onClick={() => onProgreso(reto)}>
              <TrendingUp className="size-4" /> Actualizar
            </Button>
          )}
          {onEliminar && (
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Eliminar ${reto.titulo}`}
              onClick={() => onEliminar(reto)}
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      </div>
    </li>
  )
}
