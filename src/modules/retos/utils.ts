import { hoyISO } from '@/shared/utils/format'
import type { EstadoReto, Reto } from './types'

export const progresoReto = (r: Pick<Reto, 'valorActual' | 'valorMeta'>) =>
  Math.max(0, Math.min(100, Math.round((r.valorActual / r.valorMeta) * 100)))

export function estadoReto(r: Reto, hoy = hoyISO()): EstadoReto {
  if (r.valorActual >= r.valorMeta) return 'cumplido'
  return r.fechaLimite < hoy ? 'vencido' : 'en_curso'
}

export interface ResumenAlumno {
  alumnoId: string
  total: number
  cumplidos: number
  /** % de sus retos cumplidos */
  pct: number
}

export interface ResumenRetos {
  totalRetos: number
  retosCumplidos: number
  /** % de retos cumplidos sobre el total */
  pctRetos: number
  alumnosConRetos: number
  alumnosConCumplido: number
  /** % de alumnos (con retos) que cumplieron al menos uno */
  pctAlumnos: number
  porAlumno: ResumenAlumno[]
}

const pct = (a: number, b: number) => (b === 0 ? 0 : Math.round((a / b) * 100))

/** Indicadores de cumplimiento de retos para el entrenador. */
export function resumenRetos(retos: Reto[]): ResumenRetos {
  const mapa = new Map<string, { total: number; cumplidos: number }>()
  for (const r of retos) {
    const x = mapa.get(r.alumnoId) ?? { total: 0, cumplidos: 0 }
    x.total += 1
    if (r.valorActual >= r.valorMeta) x.cumplidos += 1
    mapa.set(r.alumnoId, x)
  }
  const porAlumno = [...mapa.entries()]
    .map(([alumnoId, x]) => ({ alumnoId, ...x, pct: pct(x.cumplidos, x.total) }))
    .sort((a, b) => b.pct - a.pct || b.cumplidos - a.cumplidos)
  const retosCumplidos = porAlumno.reduce((s, a) => s + a.cumplidos, 0)
  const alumnosConCumplido = porAlumno.filter((a) => a.cumplidos > 0).length
  return {
    totalRetos: retos.length,
    retosCumplidos,
    pctRetos: pct(retosCumplidos, retos.length),
    alumnosConRetos: porAlumno.length,
    alumnosConCumplido,
    pctAlumnos: pct(alumnosConCumplido, porAlumno.length),
    porAlumno,
  }
}
