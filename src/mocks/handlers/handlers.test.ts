// @vitest-environment jsdom
import axios from 'axios'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { db, resetDb } from '../db'
import { handlers } from './index'

const server = setupServer(...handlers)
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => resetDb())
afterAll(() => server.close())

const http = axios.create({ baseURL: `${location.origin}/api`, validateStatus: () => true })
async function sesion(email: string) {
  const r = await http.post('/auth/login', { email, password: 'Demo1234' })
  return { headers: { Authorization: `Bearer ${r.data.token}` } }
}

describe('aislamiento por entrenador y roles (RNF02)', () => {
  it('un entrenador no puede ver ni editar alumnos de otro', async () => {
    const lucia = await sesion('lucia@demo.com')
    expect((await http.get('/alumnos/a1', lucia)).status).toBe(404)
    expect((await http.get('/alumnos/a1/mediciones', lucia)).status).toBe(404)
    expect((await http.patch('/alumnos/a1/estado', { activo: false }, lucia)).status).toBe(404)
    const lista = await http.get('/alumnos', lucia)
    expect(lista.data.every((a: { entrenadorId: string }) => a.entrenadorId === 't2')).toBe(true)
  })

  it('exige sesión y respeta el rol', async () => {
    expect((await http.get('/alumnos')).status).toBe(401)
    const alumno = await sesion('alumno@demo.com')
    expect((await http.post('/alumnos', {}, alumno)).status).toBe(403)
    expect((await http.get('/admin/entrenadores', alumno)).status).toBe(403)
    expect((await http.get('/reportes/dashboard', alumno)).status).toBe(403)
    const entrenador = await sesion('entrenador@demo.com')
    expect((await http.get('/admin/entrenadores', entrenador)).status).toBe(403)
    expect((await http.get('/alumnos/a2', alumno)).status).toBe(404)
    expect((await http.get('/alumnos/a1', alumno)).status).toBe(200)
  })
})

describe('avisos y recordatorios (HU22)', () => {
  it('el alumno recibe avisos, puede marcarlos como leídos', async () => {
    const alumno = await sesion('alumno@demo.com')
    const antes = await http.get('/avisos', alumno)
    expect(antes.status).toBe(200)
    expect(Array.isArray(antes.data)).toBe(true)
    // Una rutina asignada genera un aviso persistente para el alumno
    const entrenador = await sesion('entrenador@demo.com')
    const rutinas = await http.get('/rutinas', entrenador)
    await http.post(
      `/rutinas/${rutinas.data[0].id}/asignar`,
      { alumnoIds: ['a1'], desde: '2026-01-01', hasta: '2026-12-31' },
      entrenador,
    )
    const despues = await http.get('/avisos', alumno)
    const nuevo = despues.data.find((a: { tipo: string }) => a.tipo === 'rutina')
    expect(nuevo).toBeTruthy()
    expect(nuevo.leido).toBe(false)
    await http.post(`/avisos/${nuevo.id}/leer`, {}, alumno)
    const leido = (await http.get('/avisos', alumno)).data.find(
      (a: { id: string }) => a.id === nuevo.id,
    )
    expect(leido.leido).toBe(true)
    await http.post('/avisos/leer-todos', {}, alumno)
    expect((await http.get('/avisos', alumno)).data.every((a: { leido: boolean }) => a.leido)).toBe(
      true,
    )
  })

  it('al cumplir un reto se otorga la insignia y se avisa al alumno y al entrenador (HU18)', async () => {
    const alumno = await sesion('alumno@demo.com')
    const entrenador = await sesion('entrenador@demo.com')
    const reto = (await http.get('/retos', alumno)).data.find(
      (r: { valorActual: number; valorMeta: number }) => r.valorActual < r.valorMeta,
    )
    expect(reto).toBeTruthy()
    const r = await http.patch(
      `/retos/${reto.id}/progreso`,
      { valorActual: reto.valorMeta },
      alumno,
    )
    expect(r.status).toBe(200)
    const insignias = await http.get('/insignias', alumno)
    expect(insignias.data.some((i: { retoId: string }) => i.retoId === reto.id)).toBe(true)
    expect(
      (await http.get('/avisos', alumno)).data.some((a: { tipo: string }) => a.tipo === 'insignia'),
    ).toBe(true)
    expect(
      (await http.get('/avisos', entrenador)).data.some(
        (a: { tipo: string }) => a.tipo === 'insignia',
      ),
    ).toBe(true)
  })

  it('el administrador recibe un aviso por cada comprobante por verificar', async () => {
    const admin = await sesion('admin@demo.com')
    const avisos = await http.get('/avisos', admin)
    expect(avisos.data.some((a: { tipo: string }) => a.tipo === 'pago')).toBe(true)
  })
})

describe('auditoría (RNF11)', () => {
  it('registra alta y baja de alumnos y cambios de dieta con usuario y hora', async () => {
    const entrenador = await sesion('entrenador@demo.com')
    const nuevo = await http.post(
      '/alumnos',
      {
        nombre: 'Prueba Auditoria',
        email: 'auditoria@correo.com',
        sexo: 'mujer',
        objetivo: 'salud',
      },
      entrenador,
    )
    expect(nuevo.status).toBe(201)
    await http.patch(`/alumnos/${nuevo.data.id}/estado`, { activo: false }, entrenador)
    await http.post(
      '/alumnos/a1/dietas',
      { mes: '2026-12', motivoCambio: 'Ajuste de proteína', comidas: [] },
      entrenador,
    )
    const log = (await http.get('/auditoria', entrenador)).data as Array<{
      accion: string
      usuarioNombre: string
      fecha: string
    }>
    const acciones = log.map((l) => l.accion)
    expect(acciones).toContain('alta_alumno')
    expect(acciones).toContain('baja_alumno')
    expect(acciones).toContain('cambio_dieta')
    expect(log[0].usuarioNombre).toBe('Carlos Mendoza')
    expect(log[0].fecha).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/)
    // Otro entrenador no ve este historial
    const lucia = await sesion('lucia@demo.com')
    expect((await http.get('/auditoria', lucia)).data).toEqual([])
  })
})

describe('invitaciones (HU05, RNF08)', () => {
  it('exige consentimiento de datos y rechaza enlaces vencidos', async () => {
    const entrenador = await sesion('entrenador@demo.com')
    const inv = await http.post('/alumnos/a2/invitar', {}, entrenador)
    const token = (inv.data.enlace as string).split('/').pop()
    expect((await http.get(`/invitaciones/${token}`)).status).toBe(200)
    const sin = await http.post(`/invitaciones/${token}/aceptar`, { password: 'Clave1234' })
    expect(sin.status).toBe(400)
    expect(sin.data.field).toBe('consentimiento')
    // Vencida
    db.invitaciones.find((i) => i.token === token)!.expiraEn = '2020-01-01'
    const vencida = await http.get(`/invitaciones/${token}`)
    expect(vencida.status).toBe(410)
    expect(vencida.data.message).toMatch(/venció/)
  })

  it('al aceptar con consentimiento activa el acceso y avisa al entrenador', async () => {
    const entrenador = await sesion('entrenador@demo.com')
    const inv = await http.post('/alumnos/a2/invitar', {}, entrenador)
    const token = (inv.data.enlace as string).split('/').pop()
    const ok = await http.post(`/invitaciones/${token}/aceptar`, {
      password: 'Clave1234',
      consentimiento: true,
    })
    expect(ok.status).toBe(200)
    expect(db.alumnos.find((a) => a.id === 'a2')?.consentimientoDatosEn).toBeTruthy()
    expect(
      (await http.get('/avisos', entrenador)).data.some(
        (a: { tipo: string }) => a.tipo === 'acceso',
      ),
    ).toBe(true)
    expect((await http.get(`/invitaciones/${token}`)).status).toBe(404)
  })
})
