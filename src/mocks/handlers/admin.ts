import { http } from 'msw'
import type { Plan, UsoPlan } from '@/modules/admin/types'
import { db, persist, uid } from '../db'
import { currentUser, fail, respond, route } from './helpers'

const activosDe = (id: string) => db.alumnos.filter((a) => a.entrenadorId === id && a.activo).length

export const adminHandlers = [
  http.get(route('/planes'), async () => respond(db.planes)),
  http.post(route('/admin/planes'), async ({ request }) => {
    const p: Plan = { ...((await request.json()) as Plan), id: uid('plan') }
    db.planes.push(p)
    persist()
    return respond(p, 201)
  }),
  http.put(route('/admin/planes/:id'), async ({ params, request }) => {
    const i = db.planes.findIndex((p) => p.id === params.id)
    if (i < 0) return fail(404, 'El plan no existe.')
    db.planes[i] = { ...((await request.json()) as Plan), id: db.planes[i].id }
    persist()
    return respond(db.planes[i])
  }),
  http.get(route('/admin/entrenadores'), async () =>
    respond(db.entrenadores.map((e) => ({ ...e, alumnosActivos: activosDe(e.id) }))),
  ),
  http.patch(route('/admin/entrenadores/:id/plan'), async ({ params, request }) => {
    const e = db.entrenadores.find((x) => x.id === params.id)
    if (!e) return fail(404, 'El entrenador no existe.')
    e.planId = ((await request.json()) as { planId: string }).planId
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
