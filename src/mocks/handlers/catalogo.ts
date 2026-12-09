import { http } from 'msw'
import type { Ejercicio } from '@/modules/rutinas/types'
import type { Sede } from '@/modules/agenda/types'
import { db, persist, uid } from '../db'
import { auth, fail, respond, route, trainerIdOf } from './helpers'

export const catalogoHandlers = [
  // --- Ejercicios
  http.get(route('/ejercicios'), async ({ request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    const sp = new URL(request.url).searchParams
    const q = (sp.get('q') ?? '').toLowerCase()
    const grupo = sp.get('grupo')
    return respond(
      db.ejercicios
        .filter(
          (e) =>
            e.entrenadorId === trainerIdOf(a.u) &&
            (!grupo || e.grupoMuscular === grupo) &&
            (!q || e.nombre.toLowerCase().includes(q)),
        )
        .sort((x, y) => x.nombre.localeCompare(y.nombre)),
    )
  }),
  http.post(route('/ejercicios'), async ({ request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const e: Ejercicio = {
      ...((await request.json()) as Ejercicio),
      id: uid('e'),
      entrenadorId: a.u.id,
    }
    db.ejercicios.push(e)
    persist()
    return respond(e, 201)
  }),
  http.put(route('/ejercicios/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const i = db.ejercicios.findIndex((x) => x.id === params.id && x.entrenadorId === a.u.id)
    if (i < 0) return fail(404, 'El ejercicio no existe.')
    db.ejercicios[i] = {
      ...db.ejercicios[i],
      ...((await request.json()) as Ejercicio),
      id: db.ejercicios[i].id,
      entrenadorId: db.ejercicios[i].entrenadorId,
    }
    persist()
    return respond(db.ejercicios[i])
  }),
  http.delete(route('/ejercicios/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    if (!db.ejercicios.some((x) => x.id === params.id && x.entrenadorId === a.u.id))
      return fail(404, 'El ejercicio no existe.')
    const enUso = db.rutinas.some((r) =>
      r.dias.some((d) => d.ejercicios.some((e) => e.ejercicioId === params.id)),
    )
    if (enUso)
      return fail(
        409,
        'Este ejercicio forma parte de una rutina. Quítalo de las rutinas antes de eliminarlo.',
      )
    db.ejercicios = db.ejercicios.filter((e) => e.id !== params.id)
    persist()
    return respond({ ok: true })
  }),

  // --- Sedes
  http.get(route('/sedes'), async ({ request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    return respond(db.sedes.filter((s) => s.entrenadorId === trainerIdOf(a.u)))
  }),
  http.post(route('/sedes'), async ({ request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const s: Sede = { ...((await request.json()) as Sede), id: uid('s'), entrenadorId: a.u.id }
    db.sedes.push(s)
    persist()
    return respond(s, 201)
  }),
  http.put(route('/sedes/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const i = db.sedes.findIndex((x) => x.id === params.id && x.entrenadorId === a.u.id)
    if (i < 0) return fail(404, 'La sede no existe.')
    db.sedes[i] = {
      ...db.sedes[i],
      ...((await request.json()) as Sede),
      id: db.sedes[i].id,
      entrenadorId: db.sedes[i].entrenadorId,
    }
    persist()
    return respond(db.sedes[i])
  }),
  http.delete(route('/sedes/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    if (!db.sedes.some((x) => x.id === params.id && x.entrenadorId === a.u.id))
      return fail(404, 'La sede no existe.')
    if (db.horarios.some((h) => h.sedeId === params.id))
      return fail(409, 'Hay horarios en esta sede. Muévelos o elimínalos antes de borrarla.')
    db.sedes = db.sedes.filter((s) => s.id !== params.id)
    persist()
    return respond({ ok: true })
  }),
]
