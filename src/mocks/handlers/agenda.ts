import { http } from 'msw'
import type { Asistencia, AsistenciaInput, Horario } from '@/modules/agenda/types'
import { db, persist, uid } from '../db'
import { currentUser, fail, myAlumnoIds, respond, route } from './helpers'

export const agendaHandlers = [
  http.get(route('/horarios'), async ({ request }) => {
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    const ids = myAlumnoIds(u)
    const alumnoId = new URL(request.url).searchParams.get('alumnoId')
    return respond(
      db.horarios.filter((h) => ids.has(h.alumnoId) && (!alumnoId || h.alumnoId === alumnoId)),
    )
  }),
  http.post(route('/horarios'), async ({ request }) => {
    const h: Horario = { ...((await request.json()) as Horario), id: uid('h') }
    db.horarios.push(h)
    persist()
    return respond(h, 201)
  }),
  http.put(route('/horarios/:id'), async ({ params, request }) => {
    const i = db.horarios.findIndex((x) => x.id === params.id)
    if (i < 0) return fail(404, 'El horario no existe.')
    db.horarios[i] = { ...((await request.json()) as Horario), id: db.horarios[i].id }
    persist()
    return respond(db.horarios[i])
  }),
  http.delete(route('/horarios/:id'), async ({ params }) => {
    db.horarios = db.horarios.filter((h) => h.id !== params.id)
    db.asistencias = db.asistencias.filter((a) => a.horarioId !== params.id)
    persist()
    return respond({ ok: true })
  }),

  http.get(route('/asistencias'), async ({ request }) => {
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    const sp = new URL(request.url).searchParams
    const ids = myAlumnoIds(u)
    const desde = sp.get('desde') ?? '0000-00-00'
    const hasta = sp.get('hasta') ?? '9999-99-99'
    const alumnoId = sp.get('alumnoId')
    return respond(
      db.asistencias.filter(
        (a) =>
          ids.has(a.alumnoId) &&
          a.fecha >= desde &&
          a.fecha <= hasta &&
          (!alumnoId || a.alumnoId === alumnoId),
      ),
    )
  }),
  // Upsert: una sola asistencia por horario y fecha.
  http.put(route('/asistencias'), async ({ request }) => {
    const b = (await request.json()) as AsistenciaInput
    const i = db.asistencias.findIndex((a) => a.horarioId === b.horarioId && a.fecha === b.fecha)
    const registro: Asistencia = { id: i >= 0 ? db.asistencias[i].id : uid('at'), ...b }
    if (i >= 0) db.asistencias[i] = registro
    else db.asistencias.push(registro)
    persist()
    return respond(registro)
  }),
]
