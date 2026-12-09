import { describe, expect, it } from 'vitest'
import { alumnoSchema } from '@/modules/alumnos/schemas'
import { sedeSchema } from '@/modules/agenda/schemas'
import { registroSchema } from '@/modules/auth/schemas'
import { progresoSchema } from '@/modules/retos/schemas'
import { ejercicioRutinaSchema, ejercicioSchema } from '@/modules/rutinas/schemas'
import { sanitize } from './mask'
import { entero, numOpt, numReq } from './zod'

describe('sanitize', () => {
  it('celular: solo dígitos y un + inicial', () => {
    expect(sanitize('telefono', 'abc099-123 4567xyz')).toBe('0991234567')
    expect(sanitize('telefono', '+593 99 123 4567')).toBe('+593991234567')
    expect(sanitize('telefono', '0991234567890123')).toBe('099123456789')
  })
  it('nombre: sin números ni símbolos', () => {
    expect(sanitize('nombre', 'José 3 Andrés  <b>')).toBe('José Andrés b')
    expect(sanitize('nombre', "O'Brien-Ñandú")).toBe("O'Brien-Ñandú")
  })
  it('texto: permite alfanumérico y puntuación común, no etiquetas', () => {
    expect(sanitize('texto', 'Reto 5K <script>')).toBe('Reto 5K script')
  })
  it('entero y decimal', () => {
    expect(sanitize('entero', '12a.3')).toBe('123')
    expect(sanitize('decimal', '8,2,5')).toBe('8,25')
  })
  it('email: sin espacios y en minúsculas', () => {
    expect(sanitize('email', ' Ana@Correo.COM ')).toBe('ana@correo.com')
  })
})

describe('números', () => {
  it('numReq rechaza vacío, letras, notación científica y fuera de rango', () => {
    const s = numReq('Peso', 20, 500)
    expect(s.safeParse('').success).toBe(false)
    expect(s.safeParse('abc').success).toBe(false)
    expect(s.safeParse('1e2').success).toBe(false)
    expect(s.safeParse('-5').success).toBe(false)
    expect(s.safeParse('10').success).toBe(false)
    expect(s.safeParse('72,5')).toMatchObject({ success: true, data: 72.5 })
  })
  it('numOpt acepta vacío', () => {
    expect(numOpt('Grasa', 3, 70).safeParse('')).toMatchObject({ success: true, data: undefined })
    expect(numOpt('Grasa', 3, 70).safeParse('x').success).toBe(false)
  })
  it('entero rechaza decimales', () => {
    expect(entero('Series', 1, 20).safeParse('3.5').success).toBe(false)
    expect(entero('Series', 1, 20).safeParse('4').success).toBe(true)
  })
  it('un campo vacío ya no se convierte en 0', () => {
    expect(progresoSchema.safeParse({ valorActual: '' }).success).toBe(false)
  })
})

describe('alumno', () => {
  const ok = {
    nombre: 'Ana María',
    email: 'Ana@Correo.com',
    telefono: '0991234567',
    sexo: 'mujer',
    objetivo: 'salud',
  }
  it('normaliza el correo y acepta datos válidos', () => {
    expect(alumnoSchema.safeParse(ok)).toMatchObject({
      success: true,
      data: { email: 'ana@correo.com' },
    })
  })
  it('rechaza celular con letras, nombre con números y correo inválido', () => {
    expect(alumnoSchema.safeParse({ ...ok, telefono: '09912abc' }).success).toBe(false)
    expect(alumnoSchema.safeParse({ ...ok, nombre: 'Ana 123' }).success).toBe(false)
    expect(alumnoSchema.safeParse({ ...ok, email: 'ana@' }).success).toBe(false)
  })
})

describe('registro de entrenador (RF01)', () => {
  const ok = {
    nombre: 'Carlos Mendoza',
    email: 'carlos@correo.com',
    telefono: '0991234567',
    especialidad: 'Hipertrofia',
    password: 'Clave1234',
    confirmar: 'Clave1234',
    planId: 'plan-pro',
  }
  it('exige celular y especialidad', () => {
    expect(registroSchema.safeParse(ok).success).toBe(true)
    expect(registroSchema.safeParse({ ...ok, telefono: '' }).success).toBe(false)
    expect(registroSchema.safeParse({ ...ok, telefono: '12345' }).success).toBe(false)
    expect(registroSchema.safeParse({ ...ok, especialidad: '' }).success).toBe(false)
  })
})

describe('campos opcionales del PDF', () => {
  it('descripción de ejercicio, notas de rutina y horario de atención de sede', () => {
    const ej = {
      nombre: 'Press banca',
      grupoMuscular: 'pecho',
      equipo: 'barra',
      descripcion: 'Espalda pegada al banco.',
    }
    expect(ejercicioSchema.safeParse(ej).success).toBe(true)
    expect(ejercicioSchema.safeParse({ ...ej, descripcion: 'x'.repeat(301) }).success).toBe(false)
    const sede = {
      nombre: 'Sede Norte',
      direccion: 'Av. Principal 123',
      ciudad: 'Quito',
      capacidad: 5,
    }
    expect(sedeSchema.safeParse({ ...sede, horarioAtencion: 'Lun–Vie 06:00–21:00' }).success).toBe(
      true,
    )
    expect(sedeSchema.safeParse({ ...sede, horarioAtencion: '<b>' }).success).toBe(false)
    expect(sedeSchema.safeParse(sede).success).toBe(true)
    const fila = {
      id: 'x',
      ejercicioId: 'e1',
      series: 3,
      repeticiones: 10,
      cargaKg: 0,
      descansoSeg: 60,
    }
    expect(ejercicioRutinaSchema.safeParse({ ...fila, notas: 'Tempo lento' }).success).toBe(true)
    expect(ejercicioRutinaSchema.safeParse({ ...fila, notas: '{x}' }).success).toBe(false)
  })
})
