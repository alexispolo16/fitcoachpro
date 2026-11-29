import { ESCALA, anchoTronco, capsula, construirFigura, medidasDeModelo, suave } from './modelo'
import type { Medicion } from './types'

const med = (over: Partial<Medicion> = {}): Medicion => ({
  id: '1',
  alumnoId: 'a',
  fecha: '2026-01-01',
  pesoKg: 70,
  estaturaCm: 170,
  imc: 24.2,
  ...over,
})

describe('modelo corporal', () => {
  it('usa las medidas registradas y estima solo las que faltan', () => {
    const m = medidasDeModelo(med({ cinturaCm: 80, caderaCm: 96, pechoCm: 98 }))
    expect(m.c.cinturaCm).toBe(80)
    expect(m.estimadas).not.toContain('cinturaCm')
    expect(m.estimadas).toContain('musloDerCm')
  })

  it('si solo se midió un lado, el otro copia ese valor', () => {
    const m = medidasDeModelo(med({ brazoDerCm: 35 }))
    expect(m.c.brazoIzqCm).toBe(35)
    expect(m.estimadas).toContain('brazoIzqCm')
    expect(m.estimadas).not.toContain('brazoDerCm')
  })

  it('una cintura mayor produce un torso más ancho', () => {
    const fina = construirFigura(medidasDeModelo(med({ cinturaCm: 70 })))
    const ancha = construirFigura(medidasDeModelo(med({ cinturaCm: 100 })))
    expect(ancha.anchoCinturaPx).toBeGreaterThan(fina.anchoCinturaPx)
    expect(ancha.anchoCinturaPx - fina.anchoCinturaPx).toBeCloseTo(anchoTronco(30) * ESCALA, 0)
  })

  it('genera todas las partes del cuerpo y las tres guías', () => {
    const f = construirFigura(medidasDeModelo(med()))
    const ids = f.partes.map((p) => p.id)
    expect(ids).toEqual(
      expect.arrayContaining([
        'torso',
        'cabeza',
        'cuello',
        'brazo-1',
        'brazo1',
        'pierna-1',
        'pierna1',
      ]),
    )
    expect(f.guias.map((g) => g.id)).toEqual(['pecho', 'cintura', 'cadera'])
    expect(f.partes.every((p) => !p.d.includes('NaN'))).toBe(true)
  })

  it('suave y capsula devuelven trazados cerrados', () => {
    expect(
      suave([
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ]).endsWith('Z'),
    ).toBe(true)
    expect(capsula(0, 0, 0, 20, 8, 6)).toContain('A')
  })
})
