import { http } from 'msw'
import type { DatosBancarios, Entrenador, Plan, UsoPlan } from '@/modules/admin/types'
import { db, persist, uid } from '../db'
import { auth, currentUser, fail, respond, route } from './helpers'

/** Datos de ejemplo: reemplazar por la cuenta real antes de cobrar. */
const DATOS_BANCARIOS: DatosBancarios = {
  banco: 'Banco Pichincha',
  tipoCuenta: 'Cuenta corriente',
  numeroCuenta: '2100123456',
  titular: 'FitCoach Pro S.A.S.',
  identificacion: 'RUC 1792345678001',
  email: 'pagos@fitcoachpro.com',
}

const activosDe = (id: string) => db.alumnos.filter((a) => a.entrenadorId === id && a.activo).length

export const adminHandlers = [
  http.get(route('/planes'), async () => respond(db.planes)),
  http.post(route('/admin/planes'), async ({ request }) => {
    const a = await auth(request, ['ADMIN'])
    if ('err' in a) return a.err
    const p: Plan = { ...((await request.json()) as Plan), id: uid('plan') }
    db.planes.push(p)
    persist()
    return respond(p, 201)
  }),
  http.put(route('/admin/planes/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ADMIN'])
    if ('err' in a) return a.err
    const i = db.planes.findIndex((p) => p.id === params.id)
    if (i < 0) return fail(404, 'El plan no existe.')
    db.planes[i] = { ...((await request.json()) as Plan), id: db.planes[i].id }
    persist()
    return respond(db.planes[i])
  }),
  http.get(route('/admin/entrenadores'), async ({ request }) => {
    const a = await auth(request, ['ADMIN'])
    if ('err' in a) return a.err
    return respond(db.entrenadores.map((e) => ({ ...e, alumnosActivos: activosDe(e.id) })))
  }),
  http.patch(route('/admin/entrenadores/:id/plan'), async ({ params, request }) => {
    const a = await auth(request, ['ADMIN'])
    if ('err' in a) return a.err
    const e = db.entrenadores.find((x) => x.id === params.id)
    if (!e) return fail(404, 'El entrenador no existe.')
    e.planId = ((await request.json()) as { planId: string }).planId
    persist()
    return respond({ ...e, alumnosActivos: activosDe(e.id) })
  }),
  http.patch(route('/admin/entrenadores/:id/estado'), async ({ params, request }) => {
    const a = await auth(request, ['ADMIN'])
    if ('err' in a) return a.err
    const e = db.entrenadores.find((x) => x.id === params.id)
    if (!e) return fail(404, 'El entrenador no existe.')
    const { estado } = (await request.json()) as { estado: Entrenador['estado'] }
    if (!['pendiente_pago', 'por_verificar', 'activo', 'suspendido'].includes(estado))
      return fail(400, 'Estado no válido.')
    // Rechazar un comprobante: vuelve a pendiente de pago y se limpia la referencia.
    if (estado === 'pendiente_pago' && e.estado === 'por_verificar') {
      e.pagoRechazado = true
      e.referenciaPago = undefined
      e.pagoReportadoEn = undefined
    }
    if (estado === 'activo') e.pagoRechazado = false
    e.estado = estado
    persist()
    return respond({ ...e, alumnosActivos: activosDe(e.id) })
  }),
  http.get(route('/pagos/datos-bancarios'), async ({ request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    return respond(DATOS_BANCARIOS)
  }),
  http.post(route('/pagos/reportar'), async ({ request }) => {
    const u = currentUser(request)
    const e = db.entrenadores.find((x) => x.id === u?.id)
    if (!u || !e) return fail(401, 'Sesión expirada.')
    const { referencia } = (await request.json()) as { referencia: string }
    if (!referencia?.trim())
      return fail(400, 'Escribe la referencia del comprobante.', 'referencia')
    e.referenciaPago = referencia.trim()
    e.pagoRechazado = false
    e.pagoReportadoEn = new Date().toISOString().slice(0, 10)
    if (e.estado === 'pendiente_pago' || e.estado === 'suspendido') e.estado = 'por_verificar'
    persist()
    return respond({ ...e, alumnosActivos: activosDe(e.id) })
  }),
  http.get(route('/entrenadores/me/plan'), async ({ request }) => {
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    const e = db.entrenadores.find((x) => x.id === u.id)
    const plan = db.planes.find((p) => p.id === e?.planId) ?? db.planes[0]
    const alumnosActivos = activosDe(u.id)
    const uso: UsoPlan = {
      plan,
      alumnosActivos,
      limite: plan.limiteAlumnos,
      excedido: alumnosActivos > plan.limiteAlumnos,
    }
    return respond(uso)
  }),
]
