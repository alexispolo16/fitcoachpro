import type { Alumno } from '../alumnos/types'
import type { Reto } from '../retos/types'
import type { CampoMedida } from '../seguimiento/types'

export interface DashboardData {
  alumnosActivos: number
  asistenciaSemanal: Array<{ dia: string; asistio: number; falto: number }>
  asistenciaSemanalPct: number | null
  sinMedicion30d: Alumno[]
  retosPorCumplir: Array<Reto & { alumnoNombre: string }>
  sesionesHoy: Array<{
    id: string
    hora: string
    duracionMin: number
    alumnoNombre: string
    sedeNombre: string
  }>
  alumnosConFaltas: Array<{ id: string; nombre: string; faltas: number }>
}

export interface PeriodoStats {
  desde: string
  hasta: string
  pesoKg: number | null
  grasaPct: number | null
  /** Resto de medidas (tronco y extremidades por lado), última medición del periodo */
  medidas: Partial<Record<CampoMedida, number | null>>
  asistenciaPct: number | null
  cardioSesiones: number
  cardioKm: number
  cardioMin: number
  retosCumplidos: number
  retosTotal: number
}

export interface Comparativo {
  alumno: Alumno
  actual: PeriodoStats
  anterior: PeriodoStats
}
