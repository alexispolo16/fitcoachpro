import { compararMediciones } from './utils'
import type { Medicion } from './types'

const m = (over: Partial<Medicion>): Medicion => ({
  id: '1',
  alumnoId: 'a',
  fecha: '2026-01-01',
  pesoKg: 80,
  estaturaCm: 170,
  imc: 27.7,
  ...over,
})

describe('compararMediciones', () => {
  it('calcula el cambio y omite campos sin datos', () => {
    const filas = compararMediciones(
      m({ cinturaCm: 90 }),
      m({ pesoKg: 74.5, imc: 25.8, cinturaCm: 84 }),
    )
    expect(filas.map((f) => f.label)).toEqual(['Peso', 'IMC', 'Cintura'])
    expect(filas[0]).toMatchObject({ antes: 80, despues: 74.5, delta: -5.5 })
    expect(filas[2].delta).toBe(-6)
  })
  it('delta es null si el campo solo existe en una medición', () => {
    const filas = compararMediciones(m({}), m({ grasaPct: 20 }))
    expect(filas.find((f) => f.label === 'Grasa corporal')?.delta).toBeNull()
  })
})
