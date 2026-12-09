import { http } from 'msw'
import type { Asistencia, AsistenciaInput, Horario } from '@/modules/agenda/types'
import { db, persist, uid } from '../db'
import { alumnoPropio, auth, fail, myAlumnoIds, respond, route } from './helpers'

export const agendaHandlers = [
  http.get(route('/horarios'), async ({ request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    const ids = myAlumnoIds(a.u)
    const alumnoId = new URL(request.url).searchParams.get('alumnoId')
    return respond(
      db.horarios.filter(
        (h) =>
          ids.has(h.alumnoId) &&
          (a.u.rol !== 'ALUMNO' || h.alumnoId === a.u.alumnoId) &&
          (!alumnoId || h.alumnoId === alumnoId),
      ),
    )
  }),
  http.post(route('/horarios'), async ({ request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const body = (await request.json()) as Horario
    if (!alumnoPropio(a.u, body.alumnoId)) return fail(404, 'El alumno no existe.')
    if (!db.sedes.some((s) => s.id === body.sedeId && s.entrenadorId === a.u.id))
      return fail(404, 'La sede no existe.')
    const h: Horario = { ...body, id: uid('h') }
    db.horarios.push(h)
    persist()
    return respond(h, 201)
  }),
  http.put(route('/horarios/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const i = db.horarios.findIndex((x) => x.id === params.id)
    if (i < 0 || !alumnoPropio(a.u, db.horarios[i].alumnoId))
      return fail(404, 'El horario no existe.')
    db.horarios[i] = { ...((await request.json()) as Horario), id: db.horarios[i].id }
    persist()
    return respond(db.horarios[i])
  }),
  http.delete(route('/horarios/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const h = db.horarios.find((x) => x.id === params.id)
    if (!h || !alumnoPropio(a.u, h.alumnoId)) return fail(404, 'El horario no existe.')
    db.horarios = db.horarios.filter((x) => x.id !== params.id)
    db.asistencias = db.asistencias.filter((x) => x.horarioId !== params.id)
    persist()
    return respond({ ok: true })
  }),

  http.get(route('/asistencias'), async ({ request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    const sp = new URL(request.url).searchParams
    const ids = myAlumnoIds(a.u)
    const desde = sp.get('desde') ?? '0000-00-00'
    const hasta = sp.get('hasta') ?? '9999-99-99'
    const alumnoId = sp.get('alumnoId')
    return respond(
      db.asistencias.filter(
        (x) =>
          ids.has(x.alumnoId) &&
          (a.u.rol !== 'ALUMNO' || x.alumnoId === a.u.alumnoId) &&
          x.fecha >= desde &&
          x.fecha <= hasta &&
          (!alumnoId || x.alumnoId === alumnoId),
      ),
    )
  }),
  // Upsert: una sola asistencia por horario y fecha.
  http.put(route('/asistencias'), async ({ request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const b = (await request.json()) as AsistenciaInput
    if (!alumnoPropio(a.u, b.alumnoId)) return fail(404, 'El alumno no existe.')
    const i = db.asistencias.findIndex((x) => x.horarioId === b.horarioId && x.fecha === b.fecha)
    const registro: Asistencia = { id: i >= 0 ? db.asistencias[i].id : uid('at'), ...b }
    if (i >= 0) db.asistencias[i] = registro
    else db.asistencias.push(registro)
    persist()
    return respond(registro)
  }),
]
