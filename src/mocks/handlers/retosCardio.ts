import { http } from 'msw'
import type { SesionCardio } from '@/modules/cardio/types'
import type { Reto } from '@/modules/retos/types'
import { hoyISO } from '@/shared/utils/format'
import { db, persist, uid } from '../db'
import { currentUser, fail, myAlumnoIds, respond, route } from './helpers'

function otorgarInsignia(r: Reto) {
  if (r.valorActual >= r.valorMeta && !db.insignias.some((i) => i.retoId === r.id)) {
    db.insignias.push({
      id: uid('i'),
      alumnoId: r.alumnoId,
      retoId: r.id,
      titulo: r.titulo,
      obtenidaEn: hoyISO(),
    })
  }
}

export const retosCardioHandlers = [
  http.get(route('/retos'), async ({ request }) => {
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    const alumnoId = new URL(request.url).searchParams.get('alumnoId')
    const ids = myAlumnoIds(u)
    return respond(
      db.retos.filter((r) => ids.has(r.alumnoId) && (!alumnoId || r.alumnoId === alumnoId)),
    )
  }),
  http.post(route('/retos'), async ({ request }) => {
    const b = (await request.json()) as Reto
    const r: Reto = { ...b, id: uid('rt'), valorActual: 0 }
    db.retos.push(r)
    persist()
    return respond(r, 201)
  }),
  http.put(route('/retos/:id'), async ({ params, request }) => {
    const i = db.retos.findIndex((x) => x.id === params.id)
    if (i < 0) return fail(404, 'El reto no existe.')
    db.retos[i] = { ...db.retos[i], ...((await request.json()) as Reto), id: db.retos[i].id }
    otorgarInsignia(db.retos[i])
    persist()
    return respond(db.retos[i])
  }),
  http.patch(route('/retos/:id/progreso'), async ({ params, request }) => {
    const r = db.retos.find((x) => x.id === params.id)
    if (!r) return fail(404, 'El reto no existe.')
    r.valorActual = ((await request.json()) as { valorActual: number }).valorActual
    otorgarInsignia(r)
    persist()
    return respond(r)
  }),
  http.delete(route('/retos/:id'), async ({ params }) => {
    db.retos = db.retos.filter((r) => r.id !== params.id)
    persist()
    return respond({ ok: true })
  }),
  http.get(route('/insignias'), async ({ request }) => {
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    const alumnoId = new URL(request.url).searchParams.get('alumnoId')
    const ids = myAlumnoIds(u)
    return respond(
      db.insignias.filter((i) => ids.has(i.alumnoId) && (!alumnoId || i.alumnoId === alumnoId)),
    )
  }),

  http.get(route('/alumnos/:id/cardio'), async ({ params }) =>
    respond(
      db.cardio
        .filter((c) => c.alumnoId === params.id)
        .sort((a, b) => b.fecha.localeCompare(a.fecha)),
    ),
  ),
  http.post(route('/alumnos/:id/cardio'), async ({ params, request }) => {
    const c: SesionCardio = {
      ...((await request.json()) as SesionCardio),
      id: uid('c'),
      alumnoId: params.id as string,
    }
    db.cardio.push(c)
    persist()
    return respond(c, 201)
  }),
  http.delete(route('/cardio/:id'), async ({ params }) => {
    db.cardio = db.cardio.filter((c) => c.id !== params.id)
    persist()
    return respond({ ok: true })
  }),
]
