import type { Comida } from './types'

export interface Totales {
  kcal: number
  proteinaG: number
  carbosG: number
  grasasG: number
}

/** Suma kcal y macros de las comidas dadas, multiplicando por porciones. */
export function totales(comidas: Comida[]): Totales {
  return comidas.reduce<Totales>(
    (t, c) => ({
      kcal: t.kcal + c.kcal * c.porciones,
      proteinaG: t.proteinaG + c.proteinaG * c.porciones,
      carbosG: t.carbosG + c.carbosG * c.porciones,
      grasasG: t.grasasG + c.grasasG * c.porciones,
    }),
    { kcal: 0, proteinaG: 0, carbosG: 0, grasasG: 0 },
  )
}

export const totalesDia = (comidas: Comida[], dia: number) =>
  totales(comidas.filter((c) => c.dia === dia))

export const redondear = (n: number) => Math.round(n)
