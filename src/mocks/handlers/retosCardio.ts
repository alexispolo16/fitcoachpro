import { http } from 'msw'
import type { SesionCardio } from '@/modules/cardio/types'
import type { Reto } from '@/modules/retos/types'
import { hoyISO } from '@/shared/utils/format'
import { db, persist, uid } from '../db'
import { alumnoPropio, auth, fail, myAlumnoIds, respond, route } from './helpers'
import { avisar, usuarioDeAlumno } from './eventos'

/** Al cumplir el reto se otorga la insignia y se avisa al alumno y a su entrenador (HU18). */
function otorgarInsignia(r: Reto) {
  if (r.valorActual >= r.valorMeta && !db.insignias.some((i) => i.retoId === r.id)) {
    db.insignias.push({
      id: uid('i'),
      alumnoId: r.alumnoId,
      retoId: r.id,
      titulo: r.titulo,
      obtenidaEn: hoyISO(),
    })
    const al = db.alumnos.find((x) => x.id === r.alumnoId)
    avisar(
      usuarioDeAlumno(r.alumnoId)?.id,
      'insignia',
      '¡Reto cumplido!',
      `Ganaste la insignia «${r.titulo}».`,
      '/alumno/progreso?tab=retos',
    )
    avisar(
      al?.entrenadorId,
      'insignia',
      `${al?.nombre ?? 'Un alumno'} cumplió un reto`,
      `«${r.titulo}» · se otorgó la insignia.`,
      `/app/alumnos/${r.alumnoId}?tab=retos`,
    )
  }
}

export const retosCardioHandlers = [
  http.get(route('/retos'), async ({ request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    const alumnoId = new URL(request.url).searchParams.get('alumnoId')
    const ids = myAlumnoIds(a.u)
    return respond(
      db.retos.filter(
        (r) =>
          ids.has(r.alumnoId) &&
          (a.u.rol !== 'ALUMNO' || r.alumnoId === a.u.alumnoId) &&
          (!alumnoId || r.alumnoId === alumnoId),
      ),
    )
  }),
  http.post(route('/retos'), async ({ request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const b = (await request.json()) as Reto
    const al = alumnoPropio(a.u, b.alumnoId)
    if (!al) return fail(404, 'El alumno no existe.')
    const r: Reto = { ...b, id: uid('rt'), valorActual: 0 }
    db.retos.push(r)
    avisar(
      usuarioDeAlumno(al.id)?.id,
      'reto',
      'Tienes un nuevo reto',
      `${r.titulo} · meta ${r.valorMeta} ${r.metrica}`,
      '/alumno/progreso?tab=retos',
    )
    persist()
    return respond(r, 201)
  }),
  http.put(route('/retos/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const i = db.retos.findIndex((x) => x.id === params.id)
    if (i < 0 || !alumnoPropio(a.u, db.retos[i].alumnoId)) return fail(404, 'El reto no existe.')
    db.retos[i] = { ...db.retos[i], ...((await request.json()) as Reto), id: db.retos[i].id }
    otorgarInsignia(db.retos[i])
    persist()
    return respond(db.retos[i])
  }),
  // El alumno registra su marca; el entrenador también puede corregirla.
  http.patch(route('/retos/:id/progreso'), async ({ params, request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    const r = db.retos.find((x) => x.id === params.id)
    if (!r || !alumnoPropio(a.u, r.alumnoId)) return fail(404, 'El reto no existe.')
    r.valorActual = ((await request.json()) as { valorActual: number }).valorActual
    otorgarInsignia(r)
    persist()
    return respond(r)
  }),
  http.delete(route('/retos/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const r = db.retos.find((x) => x.id === params.id)
    if (!r || !alumnoPropio(a.u, r.alumnoId)) return fail(404, 'El reto no existe.')
    db.retos = db.retos.filter((x) => x.id !== params.id)
    persist()
    return respond({ ok: true })
  }),
  http.get(route('/insignias'), async ({ request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    const alumnoId = new URL(request.url).searchParams.get('alumnoId')
    const ids = myAlumnoIds(a.u)
    return respond(
      db.insignias.filter(
        (i) =>
          ids.has(i.alumnoId) &&
          (a.u.rol !== 'ALUMNO' || i.alumnoId === a.u.alumnoId) &&
          (!alumnoId || i.alumnoId === alumnoId),
      ),
    )
  }),

  http.get(route('/alumnos/:id/cardio'), async ({ params, request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    if (!alumnoPropio(a.u, params.id as string)) return fail(404, 'El alumno no existe.')
    return respond(
      db.cardio
        .filter((c) => c.alumnoId === params.id)
        .sort((x, y) => y.fecha.localeCompare(x.fecha)),
    )
  }),
  http.post(route('/alumnos/:id/cardio'), async ({ params, request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    if (!alumnoPropio(a.u, params.id as string)) return fail(404, 'El alumno no existe.')
    const c: SesionCardio = {
      ...((await request.json()) as SesionCardio),
      id: uid('c'),
      alumnoId: params.id as string,
    }
    db.cardio.push(c)
    persist()
    return respond(c, 201)
  }),
  http.delete(route('/cardio/:id'), async ({ params, request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    const c = db.cardio.find((x) => x.id === params.id)
    if (!c || !alumnoPropio(a.u, c.alumnoId)) return fail(404, 'La sesión no existe.')
    db.cardio = db.cardio.filter((x) => x.id !== params.id)
    persist()
    return respond({ ok: true })
  }),
]
