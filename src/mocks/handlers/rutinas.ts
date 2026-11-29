import { http } from 'msw'
import type { AsignarInput, Rutina, SesionRutina } from '@/modules/rutinas/types'
import { diaSemana } from '@/shared/utils/format'
import { db, persist, uid } from '../db'
import { currentUser, fail, respond, route, trainerIdOf } from './helpers'

export const rutinasHandlers = [
  http.get(route('/rutinas'), async ({ request }) => {
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    return respond(db.rutinas.filter((r) => r.entrenadorId === trainerIdOf(u)))
  }),
  http.get(route('/rutinas/:id'), async ({ params }) => {
    const r = db.rutinas.find((x) => x.id === params.id)
    return r ? respond(r) : fail(404, 'La rutina no existe.')
  }),
  http.post(route('/rutinas'), async ({ request }) => {
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    const r: Rutina = { ...((await request.json()) as Rutina), id: uid('r'), entrenadorId: u.id }
    db.rutinas.push(r)
    persist()
    return respond(r, 201)
  }),
  http.put(route('/rutinas/:id'), async ({ params, request }) => {
    const i = db.rutinas.findIndex((x) => x.id === params.id)
    if (i < 0) return fail(404, 'La rutina no existe.')
    db.rutinas[i] = {
      ...((await request.json()) as Rutina),
      id: db.rutinas[i].id,
      entrenadorId: db.rutinas[i].entrenadorId,
    }
    persist()
    return respond(db.rutinas[i])
  }),
  http.delete(route('/rutinas/:id'), async ({ params }) => {
    db.rutinas = db.rutinas.filter((r) => r.id !== params.id)
    db.asignaciones = db.asignaciones.filter((a) => a.rutinaId !== params.id)
    persist()
    return respond({ ok: true })
  }),
  http.post(route('/rutinas/:id/asignar'), async ({ params, request }) => {
    const { alumnoIds, desde, hasta } = (await request.json()) as AsignarInput
    // Una asignación nueva reemplaza a la vigente del alumno en ese rango.
    const nuevas = alumnoIds.map((alumnoId) => ({
      id: uid('as'),
      rutinaId: params.id as string,
      alumnoId,
      desde,
      hasta,
    }))
    db.asignaciones = db.asignaciones.filter(
      (a) => !(alumnoIds.includes(a.alumnoId) && a.desde <= hasta && a.hasta >= desde),
    )
    db.asignaciones.push(...nuevas)
    persist()
    return respond(nuevas, 201)
  }),
  http.get(route('/alumnos/:id/asignaciones'), async ({ params }) =>
    respond(db.asignaciones.filter((a) => a.alumnoId === params.id)),
  ),

  // Portal del alumno
  http.get(route('/alumnos/:id/rutina-hoy'), async ({ params, request }) => {
    const fecha = new URL(request.url).searchParams.get('fecha')!
    const asignacion =
      db.asignaciones.find(
        (a) => a.alumnoId === params.id && a.desde <= fecha && a.hasta >= fecha,
      ) ?? null
    const rutina = db.rutinas.find((r) => r.id === asignacion?.rutinaId) ?? null
    const dia = rutina?.dias.find((d) => d.diaSemana === diaSemana(fecha)) ?? null
    const sesion =
      db.sesionesRutina.find((s) => s.alumnoId === params.id && s.fecha === fecha) ?? null
    return respond({ asignacion, rutina, dia, sesion })
  }),
  http.put(route('/alumnos/:id/sesiones-rutina'), async ({ params, request }) => {
    const body = (await request.json()) as Omit<SesionRutina, 'id' | 'alumnoId'>
    const i = db.sesionesRutina.findIndex((s) => s.alumnoId === params.id && s.fecha === body.fecha)
    const sesion: SesionRutina = {
      id: i >= 0 ? db.sesionesRutina[i].id : uid('sr'),
      alumnoId: params.id as string,
      ...body,
    }
    if (i >= 0) db.sesionesRutina[i] = sesion
    else db.sesionesRutina.push(sesion)
    persist()
    return respond(sesion)
  }),
]
