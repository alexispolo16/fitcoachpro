import { http } from 'msw'
import type { Ejercicio } from '@/modules/rutinas/types'
import type { Sede } from '@/modules/agenda/types'
import { db, persist, uid } from '../db'
import { currentUser, fail, respond, route, trainerIdOf } from './helpers'

export const catalogoHandlers = [
  // --- Ejercicios
  http.get(route('/ejercicios'), async ({ request }) => {
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    const sp = new URL(request.url).searchParams
    const q = (sp.get('q') ?? '').toLowerCase()
    const grupo = sp.get('grupo')
    return respond(
      db.ejercicios
        .filter(
          (e) =>
            e.entrenadorId === trainerIdOf(u) &&
            (!grupo || e.grupoMuscular === grupo) &&
            (!q || e.nombre.toLowerCase().includes(q)),
        )
        .sort((a, b) => a.nombre.localeCompare(b.nombre)),
    )
  }),
  http.post(route('/ejercicios'), async ({ request }) => {
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    const e: Ejercicio = {
      ...((await request.json()) as Ejercicio),
      id: uid('e'),
      entrenadorId: u.id,
    }
    db.ejercicios.push(e)
    persist()
    return respond(e, 201)
  }),
  http.put(route('/ejercicios/:id'), async ({ params, request }) => {
    const i = db.ejercicios.findIndex((x) => x.id === params.id)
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
  http.delete(route('/ejercicios/:id'), async ({ params }) => {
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
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    return respond(db.sedes.filter((s) => s.entrenadorId === trainerIdOf(u)))
  }),
  http.post(route('/sedes'), async ({ request }) => {
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    const s: Sede = { ...((await request.json()) as Sede), id: uid('s'), entrenadorId: u.id }
    db.sedes.push(s)
    persist()
    return respond(s, 201)
  }),
  http.put(route('/sedes/:id'), async ({ params, request }) => {
    const i = db.sedes.findIndex((x) => x.id === params.id)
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
  http.delete(route('/sedes/:id'), async ({ params }) => {
    if (db.horarios.some((h) => h.sedeId === params.id))
      return fail(409, 'Hay horarios en esta sede. Muévelos o elimínalos antes de borrarla.')
    db.sedes = db.sedes.filter((s) => s.id !== params.id)
    persist()
    return respond({ ok: true })
  }),
]
