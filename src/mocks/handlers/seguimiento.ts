import { http } from 'msw'
import type { Medicion } from '@/modules/seguimiento/types'
import { calcIMC } from '@/shared/utils/health'
import { db, persist, uid } from '../db'
import { alumnoPropio, auth, fail, respond, route } from './helpers'

export const seguimientoHandlers = [
  http.get(route('/alumnos/:id/mediciones'), async ({ params, request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    if (!alumnoPropio(a.u, params.id as string)) return fail(404, 'El alumno no existe.')
    return respond(
      db.mediciones
        .filter((m) => m.alumnoId === params.id)
        .sort((x, y) => x.fecha.localeCompare(y.fecha)),
    )
  }),
  http.post(route('/alumnos/:id/mediciones'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    if (!alumnoPropio(a.u, params.id as string)) return fail(404, 'El alumno no existe.')
    const body = (await request.json()) as Medicion
    if (db.mediciones.some((m) => m.alumnoId === params.id && m.fecha === body.fecha))
      return fail(409, 'Ya hay una medición registrada en esa fecha.', 'fecha')
    const m: Medicion = {
      ...body,
      id: uid('m'),
      alumnoId: params.id as string,
      imc: calcIMC(body.pesoKg, body.estaturaCm) ?? 0,
    }
    db.mediciones.push(m)
    persist()
    return respond(m, 201)
  }),
  // Actualización parcial: permite registrar una sola medida
  http.patch(route('/mediciones/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const m = db.mediciones.find((x) => x.id === params.id)
    if (!m || !alumnoPropio(a.u, m.alumnoId)) return fail(404, 'La medición no existe.')
    const patch = (await request.json()) as Partial<Medicion>
    Object.assign(m, patch)
    m.imc = calcIMC(m.pesoKg, m.estaturaCm) ?? m.imc
    persist()
    return respond(m)
  }),
  http.delete(route('/mediciones/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const m = db.mediciones.find((x) => x.id === params.id)
    if (!m || !alumnoPropio(a.u, m.alumnoId)) return fail(404, 'La medición no existe.')
    db.mediciones = db.mediciones.filter((x) => x.id !== params.id)
    persist()
    return respond({ ok: true })
  }),
]
