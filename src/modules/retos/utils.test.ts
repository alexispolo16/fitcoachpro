import { estadoReto, progresoReto, resumenRetos } from './utils'
import type { Reto } from './types'

const reto = (valorActual: number, fechaLimite: string): Reto => ({
  id: '1',
  alumnoId: 'a',
  titulo: 't',
  metrica: 'km',
  valorMeta: 10,
  valorActual,
  fechaLimite,
})

describe('retos', () => {
  it('estado según progreso y fecha', () => {
    expect(estadoReto(reto(10, '2020-01-01'), '2026-01-01')).toBe('cumplido')
    expect(estadoReto(reto(4, '2025-12-31'), '2026-01-01')).toBe('vencido')
    expect(estadoReto(reto(4, '2026-01-01'), '2026-01-01')).toBe('en_curso')
  })
  it('porcentaje acotado a 100', () => {
    expect(progresoReto({ valorActual: 5, valorMeta: 10 })).toBe(50)
    expect(progresoReto({ valorActual: 20, valorMeta: 10 })).toBe(100)
  })
})

describe('resumenRetos', () => {
  const r = (alumnoId: string, valorActual: number): Reto => ({
    id: `${alumnoId}${valorActual}`,
    alumnoId,
    titulo: 't',
    metrica: 'km',
    valorMeta: 10,
    valorActual,
    fechaLimite: '2026-12-31',
  })
  it('calcula % de retos y % de alumnos que cumplieron al menos uno', () => {
    const res = resumenRetos([r('a', 10), r('a', 3), r('b', 4), r('c', 12)])
    expect(res).toMatchObject({
      totalRetos: 4,
      retosCumplidos: 2,
      pctRetos: 50,
      alumnosConRetos: 3,
      alumnosConCumplido: 2,
      pctAlumnos: 67,
    })
    expect(res.porAlumno[0]).toMatchObject({ alumnoId: 'c', pct: 100 })
    expect(res.porAlumno.find((x) => x.alumnoId === 'a')?.pct).toBe(50)
  })
  it('sin retos devuelve ceros', () => {
    expect(resumenRetos([])).toMatchObject({ pctRetos: 0, pctAlumnos: 0, porAlumno: [] })
  })
})
