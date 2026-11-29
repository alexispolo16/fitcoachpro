import { fusionarMusculos, matrizInversa, type PiezaFusion } from './fusion'

/** Cilindro vertical de radio 0.1 m con normales hacia fuera. */
function cilindro(anillos = 40, segmentos = 24) {
  const pos = new Float32Array(anillos * segmentos * 3)
  const nor = new Float32Array(anillos * segmentos * 3)
  const col = new Float32Array(anillos * segmentos * 3).fill(0.5)
  for (let r = 0; r < anillos; r++) {
    for (let s = 0; s < segmentos; s++) {
      const th = (s / segmentos) * Math.PI * 2
      const i = (r * segmentos + s) * 3
      pos.set([0.1 * Math.cos(th), r * 0.01, 0.1 * Math.sin(th)], i)
      nor.set([Math.cos(th), 0, Math.sin(th)], i)
    }
  }
  return { pos, nor, col, anillos, segmentos }
}

const bola = (
  x: number,
  y: number,
  z: number,
  r: number,
  color: [number, number, number],
): PiezaFusion => ({
  c: [x, y, z],
  r: [r, r, r],
  inv: matrizInversa(undefined),
  color,
})

describe('fusión de músculos', () => {
  it('desplaza hacia fuera solo dentro del músculo y deja el resto intacto', () => {
    const m = cilindro()
    const { desplazamiento, pos } = fusionarMusculos({
      ...m,
      piezas: [bola(0.06, 0.2, 0, 0.06, [1, 0, 0])],
      suavizado: 0,
    })
    const idx = (r: number, s: number) => r * m.segmentos + s
    expect(desplazamiento[idx(20, 0)]).toBeGreaterThan(0.008) // frente a la bola
    expect(desplazamiento[idx(5, 0)]).toBe(0) // lejos en altura
    expect(desplazamiento[idx(20, 12)]).toBe(0) // lado opuesto
    expect(pos[idx(20, 0) * 3]).toBeGreaterThan(0.1) // x aumentó
  })

  it('el desplazamiento es continuo (sin saltos en el borde del músculo)', () => {
    const m = cilindro(80, 48)
    const { desplazamiento } = fusionarMusculos({
      ...m,
      piezas: [bola(0.06, 0.4, 0, 0.06, [1, 0, 0])],
      suavizado: 0,
    })
    for (let r = 1; r < m.anillos; r++) {
      const a = desplazamiento[r * m.segmentos]
      const b = desplazamiento[(r - 1) * m.segmentos]
      expect(Math.abs(a - b)).toBeLessThan(0.012)
    }
  })

  it('colorea con el músculo dominante y oscurece el borde', () => {
    const m = cilindro()
    const { col } = fusionarMusculos({
      ...m,
      piezas: [bola(0.06, 0.2, 0, 0.06, [1, 0, 0])],
      suavizado: 0,
    })
    const centro = 20 * m.segmentos * 3
    expect(col[centro]).toBeGreaterThan(col[centro + 1] * 1.5) // rojo domina
    const lejos = 5 * m.segmentos * 3
    expect(col[lejos]).toBeCloseTo(0.5, 5) // sin cambios fuera
  })

  it('dos músculos solapados se combinan con soft-max (no suman por completo)', () => {
    const m = cilindro()
    const una = fusionarMusculos({
      ...m,
      piezas: [bola(0.06, 0.2, 0, 0.06, [1, 0, 0])],
      suavizado: 0,
    })
    const dos = fusionarMusculos({
      ...m,
      piezas: [bola(0.06, 0.2, 0, 0.06, [1, 0, 0]), bola(0.06, 0.2, 0, 0.06, [0, 1, 0])],
      suavizado: 0,
    })
    const i = 20 * m.segmentos
    expect(dos.desplazamiento[i]).toBeGreaterThanOrEqual(una.desplazamiento[i])
    expect(dos.desplazamiento[i]).toBeLessThan(una.desplazamiento[i] * 1.2)
  })

  it('matrizInversa alinea el eje largo: un elipsoide largo en X contiene un punto en X', () => {
    const inv = matrizInversa([1, 0, 0])
    const p: PiezaFusion = { c: [0, 0, 0], r: [0.02, 0.1, 0.02], inv, color: [1, 1, 1] }
    // punto a 0.08 m en X: dentro si el eje largo (local Y) apunta a X
    const dx = 0.08
    const ly = (inv[3] * dx) / p.r[1]
    const lx = (inv[0] * dx) / p.r[0]
    expect(ly ** 2 + lx ** 2).toBeLessThan(1)
  })
})
