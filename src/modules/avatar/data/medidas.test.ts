import type { Medicion } from '@/modules/seguimiento/types'
import { cambio, historial, proponerGuardado, regionesMedidas, valoresDe } from './medidas'
import { REGIONES, REGION_POR_ID } from './regiones'

const m = (fecha: string, over: Partial<Medicion> = {}): Medicion => ({
  id: fecha,
  alumnoId: 'a',
  fecha,
  pesoKg: 70,
  estaturaCm: 170,
  imc: 24.2,
  ...over,
})

describe('regiones', () => {
  it('define las 14 regiones pedidas, cada una con su procedimiento de medición', () => {
    expect(REGIONES).toHaveLength(14)
    expect(new Set(REGIONES.map((r) => r.id)).size).toBe(14)
    for (const r of REGIONES) {
      expect(r.punto.length).toBeGreaterThan(15)
      expect(r.procedimiento.length).toBeGreaterThan(30)
      expect(r.rango[0]).toBeLessThan(r.rango[1])
    }
    expect(REGION_POR_ID.pantorrillaDer.campo).toBe('piernaDerCm')
  })
})

describe('historial y cambios', () => {
  const ms = [
    m('2026-01-01', { cinturaCm: 90 }),
    m('2026-03-01', { cinturaCm: 86, cuelloCm: 38 }),
    m('2026-02-01'),
  ]
  it('lista solo las fechas con dato, de la más reciente a la más antigua', () => {
    expect(historial(ms, REGION_POR_ID.cintura).map((p) => p.fecha)).toEqual([
      '2026-03-01',
      '2026-01-01',
    ])
    expect(historial(ms, REGION_POR_ID.cadera)).toEqual([])
  })
  it('valoresDe y regionesMedidas cuentan solo lo registrado', () => {
    expect(valoresDe(ms[1])).toEqual({ cintura: 86, cuello: 38 })
    expect(regionesMedidas(ms[2])).toBe(0)
  })
  it('el cambio no juzga: solo indica dirección', () => {
    expect(cambio(90, 86)).toEqual({ delta: -4, direccion: 'baja' })
    expect(cambio(80, 82.5)).toEqual({ delta: 2.5, direccion: 'sube' })
    expect(cambio(80, 80)?.direccion).toBe('igual')
    expect(cambio(undefined, 80)).toBeNull()
  })
})

describe('proponerGuardado', () => {
  const ms = [m('2026-01-01', { pesoKg: 80 }), m('2026-03-01', { pesoKg: 74 })]
  it('actualiza la medición de esa fecha si existe', () => {
    expect(proponerGuardado(ms, '2026-03-01')).toEqual({
      accion: 'actualizar',
      medicionId: '2026-03-01',
    })
  })
  it('crea una nueva copiando peso y estatura de la medición anterior', () => {
    const p = proponerGuardado(ms, '2026-02-10')
    expect(p.accion).toBe('crear')
    expect(p.base).toEqual({ pesoKg: 80, estaturaCm: 170 })
  })
  it('sin ninguna medición no inventa datos', () => {
    expect(proponerGuardado([], '2026-02-10').accion).toBe('imposible')
  })
})
