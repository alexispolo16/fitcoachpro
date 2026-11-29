import type { ID } from '@/shared/types/common'

export interface Medicion {
  id: ID
  alumnoId: ID
  fecha: string
  pesoKg: number
  estaturaCm: number
  /** Calculado: kg / m² */
  imc: number
  grasaPct?: number
  cinturaCm?: number
  caderaCm?: number
  pechoCm?: number
  cuelloCm?: number
  hombrosCm?: number
  abdomenCm?: number
  brazoDerCm?: number
  brazoIzqCm?: number
  antebrazoDerCm?: number
  antebrazoIzqCm?: number
  musloDerCm?: number
  musloIzqCm?: number
  piernaDerCm?: number
  piernaIzqCm?: number
}

export type MedicionInput = Omit<Medicion, 'id' | 'alumnoId' | 'imc'>

export const CAMPOS_TRONCO = [
  { key: 'grasaPct', label: 'Grasa corporal', unit: '%' },
  { key: 'cinturaCm', label: 'Cintura', unit: 'cm' },
  { key: 'caderaCm', label: 'Cadera', unit: 'cm' },
  { key: 'pechoCm', label: 'Pecho', unit: 'cm' },
] as const

/** Extremidades: cada una se mide por lado (derecho / izquierdo). `pierna` = pantorrilla. */
export const EXTREMIDADES = [
  { label: 'Brazo', der: 'brazoDerCm', izq: 'brazoIzqCm', fem: false },
  { label: 'Antebrazo', der: 'antebrazoDerCm', izq: 'antebrazoIzqCm', fem: false },
  { label: 'Muslo', der: 'musloDerCm', izq: 'musloIzqCm', fem: false },
  { label: 'Pierna', der: 'piernaDerCm', izq: 'piernaIzqCm', fem: true },
] as const

export type CampoTronco = (typeof CAMPOS_TRONCO)[number]['key']
export type CampoExtremidad = (typeof EXTREMIDADES)[number]['der' | 'izq']
export type CampoMedida = CampoTronco | CampoExtremidad

/** Lista plana (con etiqueta por lado) para gráficas y reportes. */
export const CAMPOS_MEDIDA: ReadonlyArray<{ key: CampoMedida; label: string; unit: string }> = [
  ...CAMPOS_TRONCO,
  ...EXTREMIDADES.flatMap((e) => [
    { key: e.der, label: `${e.label} ${e.fem ? 'derecha' : 'derecho'}`, unit: 'cm' },
    { key: e.izq, label: `${e.label} ${e.fem ? 'izquierda' : 'izquierdo'}`, unit: 'cm' },
  ]),
]

/** Circunferencias adicionales (cuello, hombros, abdomen): se registran desde el avatar 3D y el formulario. */
export const CAMPOS_TRONCO_EXTRA = [
  { key: 'cuelloCm', label: 'Cuello', unit: 'cm' },
  { key: 'hombrosCm', label: 'Hombros', unit: 'cm' },
  { key: 'abdomenCm', label: 'Abdomen', unit: 'cm' },
] as const
