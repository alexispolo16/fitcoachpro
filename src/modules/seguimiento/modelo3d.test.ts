import { medidasDeModelo } from './modelo'
import { construirCuerpo3D, densificar, perimetroElipse, semiejes } from './modelo3d'
import type { Medicion } from './types'

const med = (over: Partial<Medicion> = {}): Medicion => ({
  id: '1',
  alumnoId: 'a',
  fecha: '2026-01-01',
  pesoKg: 80,
  estaturaCm: 175,
  imc: 26.1,
  pechoCm: 100,
  cinturaCm: 86,
  caderaCm: 100,
  brazoDerCm: 34,
  brazoIzqCm: 32,
  antebrazoDerCm: 27,
  antebrazoIzqCm: 27,
  musloDerCm: 58,
  musloIzqCm: 56,
  piernaDerCm: 38,
  piernaIzqCm: 37,
  ...over,
})

describe('modelo 3D', () => {
  it('la elipse reproduce exactamente la circunferencia medida', () => {
    for (const [circ, ratio] of [
      [100, 0.7],
      [86, 0.8],
      [34, 0.96],
      [58, 0.94],
    ] as const) {
      const { a, b } = semiejes(circ, ratio)
      expect(perimetroElipse(a, b)).toBeCloseTo(circ, 3)
      expect(b / a).toBeCloseTo(ratio, 6)
    }
  })

  it('densificar conserva los extremos y aumenta las estaciones', () => {
    const e = [
      { y: 0, cx: 0, cz: 0, rx: 5, rz: 5 },
      { y: 10, cx: 0, cz: 0, rx: 8, rz: 8 },
      { y: 20, cx: 0, cz: 0, rx: 6, rz: 6 },
    ]
    const d = densificar(e, 4)
    expect(d).toHaveLength(9)
    expect(d[0].y).toBe(0)
    expect(d[d.length - 1].y).toBe(20)
  })

  it('genera torso, dos piernas y dos brazos sin valores inválidos', () => {
    const cuerpo = construirCuerpo3D(medidasDeModelo(med()))
    expect(cuerpo.partes.map((p) => p.zona).sort()).toEqual([
      'brazo',
      'brazo',
      'pierna',
      'pierna',
      'torso',
    ])
    for (const p of cuerpo.partes)
      for (const e of p.estaciones) expect(Object.values(e).every(Number.isFinite)).toBe(true)
    expect(cuerpo.partes[0].estaciones.at(-1)!.y).toBeCloseTo(175, 5)
  })

  it('la cabeza llega a la estatura y los pies tocan el suelo', () => {
    const cuerpo = construirCuerpo3D(medidasDeModelo(med({ estaturaCm: 190 })))
    const torso = cuerpo.partes.find((p) => p.zona === 'torso')!
    expect(Math.max(...torso.estaciones.map((e) => e.y))).toBeCloseTo(190, 5)
    const pierna = cuerpo.partes.find((p) => p.zona === 'pierna')!
    expect(Math.min(...pierna.estaciones.map((e) => e.y))).toBeLessThan(10)
  })

  it('una cintura mayor ensancha la sección del abdomen', () => {
    const seccion = (cintura: number) => {
      const t = construirCuerpo3D(medidasDeModelo(med({ cinturaCm: cintura }))).partes[0]
      return t.estaciones.reduce((m, e) =>
        Math.abs(e.y - 0.615 * 175) < Math.abs(m.y - 0.615 * 175) ? e : m,
      )
    }
    const fina = seccion(72)
    const ancha = seccion(110)
    expect(perimetroElipse(ancha.rx, ancha.rz)).toBeGreaterThan(
      perimetroElipse(fina.rx, fina.rz) + 30,
    )
  })

  it('cada lado usa su propia medida (derecho ≠ izquierdo)', () => {
    const cuerpo = construirCuerpo3D(medidasDeModelo(med({ brazoDerCm: 40, brazoIzqCm: 30 })))
    const radio = (id: string) =>
      Math.max(...cuerpo.partes.find((p) => p.id === id)!.estaciones.map((e) => e.rx))
    expect(radio('brazo-1')).toBeGreaterThan(radio('brazo1'))
  })
})
