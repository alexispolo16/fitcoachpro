import { construirAnatomia } from './anatomia3d'
import { medidasDeModelo } from './modelo'
import { construirCuerpo3D, espesorGrasa, estacionEn, estimarGrasa, sinGrasa } from './modelo3d'
import type { Medicion } from './types'

const med: Medicion = {
  id: '1',
  alumnoId: 'a',
  fecha: '2026-01-01',
  pesoKg: 75,
  estaturaCm: 172,
  imc: 25.4,
  pechoCm: 98,
  cinturaCm: 82,
  caderaCm: 98,
  brazoDerCm: 33,
  brazoIzqCm: 32,
  antebrazoDerCm: 27,
  antebrazoIzqCm: 26,
  musloDerCm: 57,
  musloIzqCm: 56,
  piernaDerCm: 37,
  piernaIzqCm: 37,
}
const anat = (sexo: 'hombre' | 'mujer') => {
  const cuerpo = sinGrasa(construirCuerpo3D(medidasDeModelo(med), sexo), espesorGrasa(20))
  return construirAnatomia(cuerpo, sexo)
}

describe('anatomía muscular', () => {
  it('incluye los grupos musculares principales en ambos lados', () => {
    const ids = anat('hombre').map((p) => p.id)
    for (const base of [
      'pectoral',
      'deltoides',
      'biceps',
      'triceps',
      'rectoFemoral',
      'vastoLateral',
      'gemeloMedial',
      'gluteo',
      'dorsal',
      'rotula',
    ]) {
      expect(ids).toContain(`${base}D`)
      expect(ids).toContain(`${base}I`)
    }
    expect(ids.filter((i) => i.startsWith('abdominal'))).toHaveLength(8)
    expect(ids.filter((i) => i.startsWith('dedoD') || i.startsWith('dedoI'))).toHaveLength(10)
  })

  it('las mamas (tejido graso) solo existen en la figura femenina', () => {
    expect(anat('hombre').some((p) => p.id.startsWith('mama'))).toBe(false)
    const mujer = anat('mujer').filter((p) => p.id.startsWith('mama'))
    expect(mujer).toHaveLength(2)
    expect(mujer[0].material).toBe('grasa')
  })

  it('todas las piezas tienen valores finitos y tamaños positivos', () => {
    for (const p of [...anat('hombre'), ...anat('mujer')]) {
      expect([...p.pos, ...p.tam].every(Number.isFinite)).toBe(true)
      expect(p.tam.every((t) => t > 0)).toBe(true)
    }
  })

  it('la mujer tiene el pectoral más pequeño que el hombre', () => {
    const grosor = (s: 'hombre' | 'mujer') => anat(s).find((p) => p.id === 'pectoralD')!.tam[0]
    expect(grosor('mujer')).toBeLessThan(grosor('hombre'))
  })
})

describe('capas de grasa y músculo', () => {
  it('más % de grasa = más espesor, dentro de límites', () => {
    expect(espesorGrasa(10)).toBeLessThan(espesorGrasa(30))
    expect(espesorGrasa(1)).toBe(0.25)
    expect(espesorGrasa(80)).toBe(3)
  })
  it('estima más grasa con IMC alto y en la mujer', () => {
    expect(estimarGrasa(32, 'hombre')).toBeGreaterThan(estimarGrasa(22, 'hombre'))
    expect(estimarGrasa(25, 'mujer')).toBeGreaterThan(estimarGrasa(25, 'hombre'))
  })
  it('el cuerpo sin grasa es más delgado salvo en la cabeza', () => {
    const base = construirCuerpo3D(medidasDeModelo(med))
    const mus = sinGrasa(base, 2)
    const t0 = base.partes[0]
    const t1 = mus.partes[0]
    const y = 0.615 * 172
    expect(estacionEn(t1, y).rx).toBeLessThan(estacionEn(t0, y).rx)
    expect(estacionEn(t1, 0.95 * 172).rx).toBeCloseTo(estacionEn(t0, 0.95 * 172).rx, 5)
  })
})
