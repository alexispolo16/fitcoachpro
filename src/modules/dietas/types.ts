import type { ID } from '@/shared/types/common'

export type TipoComida = 'Desayuno' | 'Colación AM' | 'Almuerzo' | 'Colación PM' | 'Cena'
export const TIPOS_COMIDA: TipoComida[] = [
  'Desayuno',
  'Colación AM',
  'Almuerzo',
  'Colación PM',
  'Cena',
]

export interface Comida {
  id: ID
  /** 1 = lunes … 7 = domingo */
  dia: number
  tipo: TipoComida
  descripcion: string
  porciones: number
  kcal: number
  proteinaG: number
  carbosG: number
  grasasG: number
}

export interface PlanAlimentacion {
  id: ID
  alumnoId: ID
  /** aaaa-mm */
  mes: string
  version: number
  motivoCambio: string
  creadoEn: string
  comidas: Comida[]
}

export interface PlanInput {
  mes: string
  motivoCambio: string
  comidas: Comida[]
}
