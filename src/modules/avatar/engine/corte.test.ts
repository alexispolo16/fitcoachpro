import { cortar, perimetroEn, type Plano } from './corte'

/** Cilindro cerrado (radio r, de y=0 a y=h) triangulado. */
function cilindro(r: number, h: number, seg = 64, anillos = 8) {
  const pos: number[] = []
  const idx: number[] = []
  for (let a = 0; a <= anillos; a++) {
    for (let s = 0; s < seg; s++) {
      const th = (s / seg) * Math.PI * 2
      pos.push(r * Math.cos(th), (a / anillos) * h, r * Math.sin(th))
    }
  }
  for (let a = 0; a < anillos; a++) {
    for (let s = 0; s < seg; s++) {
      const i = a * seg + s
      const j = a * seg + ((s + 1) % seg)
      idx.push(i, j, i + seg, j, j + seg, i + seg)
    }
  }
  return { pos: new Float32Array(pos), idx }
}

const horizontal = (y: number): Plano => ({ c: [0, y, 0], n: [0, 1, 0] })

describe('corte de malla', () => {
  it('el perímetro de un cilindro es 2πr', () => {
    const { pos, idx } = cilindro(0.1, 1)
    const c = perimetroEn(pos, idx, horizontal(0.5), 5)!
    expect(c.perimetro).toBeCloseTo(2 * Math.PI * 0.1, 2)
    expect(c.puntos.length).toBeGreaterThan(40)
  })

  it('un plano oblicuo da una elipse de mayor perímetro', () => {
    const { pos, idx } = cilindro(0.1, 1)
    const s = Math.SQRT1_2
    const oblicuo = perimetroEn(pos, idx, { c: [0, 0.5, 0], n: [0, s, s] }, 5)!
    expect(oblicuo.perimetro).toBeGreaterThan(2 * Math.PI * 0.1 * 1.05)
  })

  it('con dos cilindros separados elige el más cercano al centro pedido', () => {
    const a = cilindro(0.1, 1)
    const b = cilindro(0.05, 1)
    const pos = new Float32Array([
      ...a.pos,
      ...Array.from(b.pos, (v, i) => (i % 3 === 0 ? v + 1 : v)),
    ])
    const idx = [...a.idx, ...b.idx.map((i) => i + a.pos.length / 3)]
    const c = perimetroEn(pos, idx, { c: [1, 0.5, 0], n: [0, 1, 0] }, 5)!
    expect(c.perimetro).toBeCloseTo(2 * Math.PI * 0.05, 2)
    expect(cortar(pos, idx, horizontal(0.5))).toHaveLength(2)
  })

  it('un plano fuera de la malla no produce contornos', () => {
    const { pos, idx } = cilindro(0.1, 1)
    expect(cortar(pos, idx, horizontal(5))).toHaveLength(0)
  })
})
