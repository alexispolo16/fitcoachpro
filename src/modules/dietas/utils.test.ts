import { totales, totalesDia } from './utils'
import type { Comida } from './types'

const c = (dia: number, kcal: number, porciones = 1): Comida => ({
  id: `${dia}-${kcal}`,
  dia,
  tipo: 'Almuerzo',
  descripcion: 'x',
  porciones,
  kcal,
  proteinaG: 10,
  carbosG: 20,
  grasasG: 5,
})

describe('totales de dieta', () => {
  it('suma kcal y macros multiplicando por porciones', () => {
    expect(totales([c(1, 400), c(1, 300, 2)])).toEqual({
      kcal: 1000,
      proteinaG: 30,
      carbosG: 60,
      grasasG: 15,
    })
  })
  it('filtra por día', () => {
    expect(totalesDia([c(1, 400), c(2, 900)], 2).kcal).toBe(900)
  })
})
