import {
  avanceHaciaObjetivo,
  calcIMC,
  calcRitmo,
  categoriaIMC,
  diferencia,
  formatRitmo,
  porcentajeAsistencia,
} from './health'

describe('IMC', () => {
  it('calcula kg / m² con un decimal', () => {
    expect(calcIMC(70, 175)).toBe(22.9)
    expect(calcIMC(95, 177)).toBe(30.3)
  })
  it('devuelve null si faltan datos', () => {
    expect(calcIMC(undefined, 170)).toBeNull()
    expect(calcIMC(70, 0)).toBeNull()
  })
  it('clasifica según los cortes de la OMS', () => {
    expect(categoriaIMC(18.4)).toBe('Bajo peso')
    expect(categoriaIMC(22)).toBe('Normal')
    expect(categoriaIMC(27)).toBe('Sobrepeso')
    expect(categoriaIMC(31)).toBe('Obesidad')
  })
})

describe('ritmo de cardio', () => {
  it('calcula min/km', () => {
    expect(calcRitmo(30, 5)).toBe(6)
    expect(calcRitmo(30, 0)).toBeNull()
  })
  it('formatea mm:ss y redondea los 60 segundos', () => {
    expect(formatRitmo(5.5)).toBe('5:30 min/km')
    expect(formatRitmo(5.9999)).toBe('6:00 min/km')
    expect(formatRitmo(null)).toBe('—')
  })
})

describe('avance hacia el peso objetivo', () => {
  it('funciona al bajar de peso', () => {
    expect(avanceHaciaObjetivo(80, 75, 70)).toBe(50)
  })
  it('funciona al subir de peso', () => {
    expect(avanceHaciaObjetivo(60, 63, 66)).toBe(50)
  })
  it('se acota a 0–100', () => {
    expect(avanceHaciaObjetivo(80, 85, 70)).toBe(0)
    expect(avanceHaciaObjetivo(80, 65, 70)).toBe(100)
  })
})

describe('diferencia y asistencia', () => {
  it('diferencia con la medición anterior', () => {
    expect(diferencia(70.6, 71.9)).toBe(-1.3)
    expect(diferencia(70, null)).toBeNull()
  })
  it('las justificadas no penalizan el porcentaje', () => {
    expect(porcentajeAsistencia(['asistio', 'asistio', 'falto', 'justifico'])).toBe(67)
    expect(porcentajeAsistencia(['justifico'])).toBeNull()
  })
})
