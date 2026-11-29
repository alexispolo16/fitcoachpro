import { addDays, diaSemana, formatFecha, inicioSemana } from './format'

describe('fechas', () => {
  it('formatea dd/mm/aaaa sin desfase de zona horaria', () => {
    expect(formatFecha('2026-03-05')).toBe('05/03/2026')
    expect(formatFecha('2026-03-05T23:30:00Z')).toBe('05/03/2026')
    expect(formatFecha(null)).toBe('—')
  })
  it('suma días cruzando meses', () => {
    expect(addDays('2026-01-30', 3)).toBe('2026-02-02')
  })
  it('lunes = 1 y domingo = 7', () => {
    expect(diaSemana('2026-10-19')).toBe(1)
    expect(diaSemana('2026-10-25')).toBe(7)
    expect(inicioSemana('2026-10-25')).toBe('2026-10-19')
  })
})
