import { http } from 'msw'
import type { AsignarInput, Rutina, SesionRutina } from '@/modules/rutinas/types'
import { diaSemana, formatFecha } from '@/shared/utils/format'
import { db, persist, uid } from '../db'
import { alumnoPropio, auth, fail, respond, route, trainerIdOf } from './helpers'
import { auditar, avisar, usuarioDeAlumno } from './eventos'

export const rutinasHandlers = [
  http.get(route('/rutinas'), async ({ request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    return respond(db.rutinas.filter((r) => r.entrenadorId === trainerIdOf(a.u)))
  }),
  http.get(route('/rutinas/:id'), async ({ params, request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    const r = db.rutinas.find((x) => x.id === params.id && x.entrenadorId === trainerIdOf(a.u))
    return r ? respond(r) : fail(404, 'La rutina no existe.')
  }),
  http.post(route('/rutinas'), async ({ request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const r: Rutina = { ...((await request.json()) as Rutina), id: uid('r'), entrenadorId: a.u.id }
    db.rutinas.push(r)
    persist()
    return respond(r, 201)
  }),
  http.put(route('/rutinas/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const i = db.rutinas.findIndex((x) => x.id === params.id && x.entrenadorId === a.u.id)
    if (i < 0) return fail(404, 'La rutina no existe.')
    db.rutinas[i] = {
      ...((await request.json()) as Rutina),
      id: db.rutinas[i].id,
      entrenadorId: db.rutinas[i].entrenadorId,
    }
    persist()
    return respond(db.rutinas[i])
  }),
  http.delete(route('/rutinas/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    if (!db.rutinas.some((x) => x.id === params.id && x.entrenadorId === a.u.id))
      return fail(404, 'La rutina no existe.')
    db.rutinas = db.rutinas.filter((r) => r.id !== params.id)
    db.asignaciones = db.asignaciones.filter((x) => x.rutinaId !== params.id)
    persist()
    return respond({ ok: true })
  }),
  http.post(route('/rutinas/:id/asignar'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const rutina = db.rutinas.find((x) => x.id === params.id && x.entrenadorId === a.u.id)
    if (!rutina) return fail(404, 'La rutina no existe.')
    const { alumnoIds, desde, hasta } = (await request.json()) as AsignarInput
    const propios = alumnoIds.filter((id) => alumnoPropio(a.u, id))
    // Una asignación nueva reemplaza a la vigente del alumno en ese rango.
    const nuevas = propios.map((alumnoId) => ({
      id: uid('as'),
      rutinaId: rutina.id,
      alumnoId,
      desde,
      hasta,
    }))
    db.asignaciones = db.asignaciones.filter(
      (x) => !(propios.includes(x.alumnoId) && x.desde <= hasta && x.hasta >= desde),
    )
    db.asignaciones.push(...nuevas)
    for (const id of propios) {
      const al = db.alumnos.find((x) => x.id === id)
      auditar(a.u, 'asignacion_rutina', `«${rutina.nombre}» asignada a ${al?.nombre ?? id}`)
      avisar(
        usuarioDeAlumno(id)?.id,
        'rutina',
        'Nueva rutina asignada',
        `${rutina.nombre} · del ${formatFecha(desde)} al ${formatFecha(hasta)}`,
        '/alumno/entrenamiento',
      )
    }
    persist()
    return respond(nuevas, 201)
  }),
  http.get(route('/alumnos/:id/asignaciones'), async ({ params, request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    if (!alumnoPropio(a.u, params.id as string)) return fail(404, 'El alumno no existe.')
    return respond(db.asignaciones.filter((x) => x.alumnoId === params.id))
  }),

  // Portal del alumno
  http.get(route('/alumnos/:id/rutina-hoy'), async ({ params, request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    if (!alumnoPropio(a.u, params.id as string)) return fail(404, 'El alumno no existe.')
    const fecha = new URL(request.url).searchParams.get('fecha')!
    const asignacion =
      db.asignaciones.find(
        (x) => x.alumnoId === params.id && x.desde <= fecha && x.hasta >= fecha,
      ) ?? null
    const rutina = db.rutinas.find((r) => r.id === asignacion?.rutinaId) ?? null
    const dia = rutina?.dias.find((d) => d.diaSemana === diaSemana(fecha)) ?? null
    const sesion =
      db.sesionesRutina.find((s) => s.alumnoId === params.id && s.fecha === fecha) ?? null
    return respond({ asignacion, rutina, dia, sesion })
  }),
  http.put(route('/alumnos/:id/sesiones-rutina'), async ({ params, request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    if (!alumnoPropio(a.u, params.id as string)) return fail(404, 'El alumno no existe.')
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
