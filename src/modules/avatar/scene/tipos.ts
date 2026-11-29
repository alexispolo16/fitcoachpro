export type VistaId = 'frontal' | 'posterior' | 'izquierda' | 'derecha'

export const VISTAS: Array<{ id: VistaId; nombre: string; abreviatura: string }> = [
  { id: 'frontal', nombre: 'Frontal', abreviatura: 'Frente' },
  { id: 'posterior', nombre: 'Posterior', abreviatura: 'Espalda' },
  { id: 'izquierda', nombre: 'Lateral izquierda', abreviatura: 'Izq.' },
  { id: 'derecha', nombre: 'Lateral derecha', abreviatura: 'Der.' },
]

/** Posición de la cámara por vista. El avatar mira a +Z; su izquierda está en +X. */
export const DIRECCION_VISTA: Record<VistaId, [number, number, number]> = {
  frontal: [0, 0.04, 1],
  posterior: [0, 0.04, -1],
  izquierda: [1, 0.04, 0],
  derecha: [-1, 0.04, 0],
}

export const TONOS_PIEL = [
  { id: 'claro', nombre: 'Piel clara', mult: [1, 1, 1], muestra: '#efcdb4' },
  { id: 'media', nombre: 'Piel media', mult: [0.86, 0.72, 0.62], muestra: '#d3a183' },
  { id: 'canela', nombre: 'Piel canela', mult: [0.7, 0.52, 0.4], muestra: '#a97652' },
  { id: 'oscura', nombre: 'Piel oscura', mult: [0.5, 0.36, 0.27], muestra: '#774e36' },
] as const

export type TonoId = (typeof TONOS_PIEL)[number]['id']
