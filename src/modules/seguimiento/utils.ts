import { diferencia } from '@/shared/utils/health'
import { CAMPOS_MEDIDA, type Medicion } from './types'

export interface FilaAntesDespues {
  label: string
  unit: string
  antes: number | null
  despues: number | null
  /** despues − antes; null si falta alguno de los dos */
  delta: number | null
}

/** Compara dos mediciones campo a campo; omite los campos que no se registraron en ninguna. */
export function compararMediciones(antes: Medicion, despues: Medicion): FilaAntesDespues[] {
  const fila = (label: string, unit: string, a?: number, d?: number): FilaAntesDespues => ({
    label,
    unit,
    antes: a ?? null,
    despues: d ?? null,
    delta: diferencia(d, a),
  })
  return [
    fila('Peso', 'kg', antes.pesoKg, despues.pesoKg),
    fila('IMC', '', antes.imc, despues.imc),
    ...CAMPOS_MEDIDA.map((c) => fila(c.label, c.unit, antes[c.key], despues[c.key])),
  ].filter((f) => f.antes != null || f.despues != null)
}
