import { gruposDePosicion, regionMasCercana, soldarNormales } from './seleccion'
import type { Contorno3D } from './motor'

const anillo = (y: number, r = 0.15): Contorno3D => ({
  perimetroCm: 94,
  puntos: Array.from(
    { length: 24 },
    (_, i) =>
      [r * Math.cos((i / 24) * Math.PI * 2), y, r * Math.sin((i / 24) * Math.PI * 2)] as [
        number,
        number,
        number,
      ],
  ),
})

describe('selección por cercanía', () => {
  const contornos = { pecho: anillo(1.3), cintura: anillo(1.05), cadera: anillo(0.9) }
  it('elige el contorno más cercano al clic', () => {
    expect(regionMasCercana([0, 1.28, 0.15], contornos)).toBe('pecho')
    expect(regionMasCercana([0.15, 1.04, 0], contornos)).toBe('cintura')
    expect(regionMasCercana([0, 0.85, 0.15], contornos)).toBe('cadera')
  })
  it('no selecciona nada si el clic queda lejos de todas las cintas', () => {
    expect(regionMasCercana([0, 0.2, 0.15], contornos)).toBeNull()
  })
})

describe('normales soldadas', () => {
  it('agrupa vértices en la misma posición', () => {
    const pos = new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 0])
    expect(Array.from(gruposDePosicion(pos))).toEqual([0, 1, 0])
  })
  it('promedia las normales de un mismo grupo', () => {
    const n = new Float32Array([1, 0, 0, 0, 1, 0, 0, 1, 0])
    soldarNormales(n, Int32Array.from([0, 1, 0]))
    expect(n[0]).toBeCloseTo(Math.SQRT1_2, 5)
    expect(n[1]).toBeCloseTo(Math.SQRT1_2, 5)
    expect(n[6]).toBeCloseTo(Math.SQRT1_2, 5)
  })
})
