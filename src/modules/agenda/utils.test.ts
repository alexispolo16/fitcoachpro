import { cruces } from './utils'
import type { Horario, Sede } from './types'

const sede = (id: string, capacidad: number): Sede => ({
  id,
  entrenadorId: 't',
  nombre: `Sede ${id}`,
  direccion: 'x',
  ciudad: 'Quito',
  capacidad,
})
const h = (id: string, alumnoId: string, sedeId: string, hora: string, dia = 1): Horario => ({
  id,
  alumnoId,
  sedeId,
  dia,
  hora,
  duracionMin: 60,
})

describe('cruces de horarios', () => {
  const sedes = [sede('s1', 2), sede('s2', 5)]

  it('detecta que el mismo alumno tenga dos sesiones solapadas', () => {
    const todos = [h('a', 'al1', 's1', '07:00'), h('b', 'al1', 's2', '07:30')]
    expect(cruces(todos[0], todos, sedes).map((c) => c.tipo)).toEqual(['alumno'])
  })
  it('detecta cuando la sede supera su capacidad', () => {
    const todos = [
      h('a', 'al1', 's1', '07:00'),
      h('b', 'al2', 's1', '07:00'),
      h('c', 'al3', 's1', '07:30'),
    ]
    expect(cruces(todos[2], todos, sedes).map((c) => c.tipo)).toEqual(['sede'])
  })
  it('sesiones consecutivas no se solapan', () => {
    const todos = [h('a', 'al1', 's1', '07:00'), h('b', 'al1', 's1', '08:00')]
    expect(cruces(todos[0], todos, sedes)).toEqual([])
  })
  it('otro día no cuenta', () => {
    const todos = [h('a', 'al1', 's1', '07:00', 1), h('b', 'al1', 's1', '07:00', 2)]
    expect(cruces(todos[0], todos, sedes)).toEqual([])
  })
})

import { validarAsignacion } from './utils'

describe('validarAsignacion', () => {
  const filas = (activos: number[]) =>
    [1, 2, 3, 4, 5].map((dia) => ({ dia, activo: activos.includes(dia), hora: '', sedeId: '' }))
  const base = { alumnoId: 'a1', sedeId: 's1', hora: '07:00', duracionMin: 60 }

  it('exige al menos un día', () => {
    expect(validarAsignacion({ ...base, filas: filas([]) })).toContain('Marca al menos un día.')
  })
  it('acepta lunes a viernes con una hora distinta en un día', () => {
    const f = filas([1, 2, 3, 4, 5]).map((x) => (x.dia === 3 ? { ...x, hora: '18:00' } : x))
    expect(validarAsignacion({ ...base, filas: f })).toEqual([])
  })
  it('pide sede y hora válidas', () => {
    const f = filas([1]).map((x) => (x.dia === 1 ? { ...x, hora: '25:99' } : x))
    const err = validarAsignacion({ ...base, sedeId: '', filas: f })
    expect(err).toContain('Elige la sede.')
    expect(err).toContain('Escribe una hora válida en cada día marcado.')
  })
})

describe('hayBloqueo', () => {
  it('un cruce del mismo alumno bloquea; el de capacidad de sede solo advierte', async () => {
    const { hayBloqueo } = await import('./utils')
    expect(hayBloqueo([{ tipo: 'alumno', mensaje: 'x' }])).toBe(true)
    expect(hayBloqueo([{ tipo: 'sede', mensaje: 'x' }])).toBe(false)
    expect(hayBloqueo([])).toBe(false)
  })
})
