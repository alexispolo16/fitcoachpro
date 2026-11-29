import type { DatosAvatar, RegionGLB } from './motor'
import { LIMITE_MORPH, resolverAvatar } from './motor'

/** Tubo vertical de radio 0.1 m y 1 m de alto; el morph "cintura_mas" engorda +50 % y "_menos" adelgaza −30 %. */
function tubo(): DatosAvatar {
  const seg = 48
  const anillos = 21
  const pos: number[] = []
  const radial: number[] = []
  const idx: number[] = []
  for (let a = 0; a < anillos; a++)
    for (let s = 0; s < seg; s++) {
      const th = (s / seg) * Math.PI * 2
      pos.push(0.1 * Math.cos(th), a * 0.05, 0.1 * Math.sin(th))
      radial.push(Math.cos(th), 0, Math.sin(th))
    }
  for (let a = 0; a < anillos - 1; a++)
    for (let s = 0; s < seg; s++) {
      const i = a * seg + s
      const j = a * seg + ((s + 1) % seg)
      idx.push(i, j, i + seg, j, j + seg, i + seg)
    }
  const posBase = new Float32Array(pos)
  const mas = Float32Array.from(radial, (v) => v * 0.05)
  const menos = Float32Array.from(radial, (v) => v * -0.03)
  const region: RegionGLB = {
    id: 'cintura',
    centro: [0, 0.5, 0],
    normal: [0, 1, 0],
    radio: 0.4,
    perimetroBaseCm: 62.8,
    morph: 'cintura',
    eje: 'v',
  }
  return {
    sexo: 'hombre',
    alturaM: 1,
    posBase,
    indices: Uint32Array.from(idx),
    morphs: { cintura_mas: mas, cintura_menos: menos },
    regiones: [region],
  }
}

describe('motor de medidas', () => {
  it('sin valores deja el modelo base', () => {
    const d = tubo()
    const r = resolverAvatar(d, { valoresCm: {}, estaturaCm: 100 })
    expect(r.contornos.cintura!.perimetroCm).toBeCloseTo(62.8, 0)
    expect(r.fueraDeRango).toEqual([])
  })

  it('alcanza un valor mayor que el base (engordar)', () => {
    const r = resolverAvatar(tubo(), { valoresCm: { cintura: 80 }, estaturaCm: 100 })
    expect(r.contornos.cintura!.perimetroCm).toBeCloseTo(80, 0)
    expect(r.pesos.cintura_mas).toBeGreaterThan(0)
    expect(r.pesos.cintura_menos).toBe(0)
  })

  it('alcanza un valor menor que el base (adelgazar)', () => {
    const r = resolverAvatar(tubo(), { valoresCm: { cintura: 55 }, estaturaCm: 100 })
    expect(r.contornos.cintura!.perimetroCm).toBeCloseTo(55, 0)
    expect(r.pesos.cintura_menos).toBeGreaterThan(0)
  })

  it('alcanza medidas muy por encima de lo que dan los morphs (obesidad severa) con deformación radial', () => {
    const r = resolverAvatar(tubo(), { valoresCm: { cintura: 160 }, estaturaCm: 100 })
    expect(r.contornos.cintura!.perimetroCm).toBeCloseTo(160, 0)
    expect(r.fueraDeRango).toEqual([])
    expect(r.pesos.cintura_mas).toBeCloseTo(LIMITE_MORPH, 5)
  })

  it('también reduce mucho más de lo que dan los morphs', () => {
    const r = resolverAvatar(tubo(), { valoresCm: { cintura: 35 }, estaturaCm: 100 })
    expect(r.contornos.cintura!.perimetroCm).toBeCloseTo(35, 0)
  })

  it('solo se marca fuera de rango lo que supera el factor radial máximo', () => {
    const r = resolverAvatar(tubo(), { valoresCm: { cintura: 900 }, estaturaCm: 100 })
    expect(r.fueraDeRango).toContain('cintura')
  })

  it('la deformación radial es local: lejos de la región solo actúa el morph, no el inflado', () => {
    const gordo = resolverAvatar(tubo(), { valoresCm: { cintura: 160 }, estaturaCm: 100 })
    const radio = (anillo: number) =>
      Math.hypot(gordo.pos[anillo * 48 * 3], gordo.pos[anillo * 48 * 3 + 2])
    // el morph (global en este tubo sintético) deja 0,10 + 1,6 × 0,05 = 0,18 m
    expect(radio(0)).toBeCloseTo(0.18, 4)
    // en la región (y = 0,5) se llega a 160 cm de perímetro → 0,2546 m
    expect(radio(10)).toBeCloseTo(160 / 100 / (2 * Math.PI), 2)
  })

  it('la estatura escala los centímetros medidos', () => {
    const r = resolverAvatar(tubo(), { valoresCm: {}, estaturaCm: 200 })
    expect(r.escala).toBeCloseTo(2, 5)
    expect(r.contornos.cintura!.perimetroCm).toBeCloseTo(62.8 * 2, 0)
  })

  it('el IMC alto activa el morph de peso y el bajo, el contrario', () => {
    expect(
      resolverAvatar(tubo(), { valoresCm: {}, imc: 31, estaturaCm: 100 }).pesos.peso_mas,
    ).toBeCloseTo(1, 5)
    expect(
      resolverAvatar(tubo(), { valoresCm: {}, imc: 17, estaturaCm: 100 }).pesos.peso_menos,
    ).toBeCloseTo(1, 5)
  })
})
