import { formatNum } from '@/shared/utils/format'
import { diferencia } from '@/shared/utils/health'
import { CAMPOS_MEDIDA } from '../seguimiento/types'
import type { Comparativo, PeriodoStats } from './types'

export interface FilaComparativo {
  metrica: string
  anterior: string
  actual: string
  /** Texto de la variación con signo; null si no hay datos en ambos periodos */
  delta: string | null
  /** Variación numérica (para el color/flecha) */
  deltaNum: number | null
}

const fila = (
  metrica: string,
  unit: string,
  a: number | null,
  b: number | null,
  digits = 1,
): FilaComparativo => {
  const d = diferencia(b, a)
  return {
    metrica,
    anterior: a == null ? '—' : `${formatNum(a, digits)} ${unit}`.trim(),
    actual: b == null ? '—' : `${formatNum(b, digits)} ${unit}`.trim(),
    delta:
      d == null
        ? null
        : `${d > 0 ? '+' : d < 0 ? '−' : ''}${formatNum(Math.abs(d), digits)} ${unit}`.trim(),
    deltaNum: d,
  }
}

const SIN_GRASA = CAMPOS_MEDIDA.filter((c) => c.key !== 'grasaPct')

/** Filas del reporte "periodo actual vs anterior". Una sola fuente para pantalla y PDF. */
export function filasComparativo({
  actual: a,
  anterior: p,
}: Pick<Comparativo, 'actual' | 'anterior'>) {
  const secciones: Array<{ titulo: string; filas: FilaComparativo[] }> = [
    {
      titulo: 'Peso y medidas',
      filas: [
        fila('Peso', 'kg', p.pesoKg, a.pesoKg),
        fila('Grasa corporal', '%', p.grasaPct, a.grasaPct),
        ...SIN_GRASA.map((c) =>
          fila(c.label, c.unit, p.medidas[c.key] ?? null, a.medidas[c.key] ?? null),
        ),
      ],
    },
    { titulo: 'Asistencia', filas: [fila('Asistencia', '%', p.asistenciaPct, a.asistenciaPct, 0)] },
    {
      titulo: 'Cardio',
      filas: [
        fila('Sesiones', '', p.cardioSesiones, a.cardioSesiones, 0),
        fila('Distancia', 'km', p.cardioKm, a.cardioKm),
        fila('Tiempo', 'min', p.cardioMin, a.cardioMin, 0),
      ],
    },
    {
      titulo: 'Retos',
      filas: [
        fila('Retos cumplidos', '', p.retosCumplidos, a.retosCumplidos, 0),
        fila('Retos con fecha en el periodo', '', p.retosTotal, a.retosTotal, 0),
      ],
    },
  ]
  return secciones
}

export const rangoPeriodo = (p: PeriodoStats) => `${p.desde} – ${p.hasta}`
