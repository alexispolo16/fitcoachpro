import { http } from 'msw'
import type { Alumno } from '@/modules/alumnos/types'
import { addDays, hoyISO } from '@/shared/utils/format'
import { db, persist, uid } from '../db'
import { alumnoPropio, auth, fail, myAlumnos, respond, route } from './helpers'
import { auditar } from './eventos'

const emailTomado = (email: string, excluirId?: string) =>
  db.alumnos.some((a) => a.email.toLowerCase() === email.toLowerCase() && a.id !== excluirId) ||
  db.users.some(
    (u) =>
      u.email.toLowerCase() === email.toLowerCase() &&
      u.alumnoId !== excluirId &&
      u.rol !== 'ALUMNO',
  )

export const alumnosHandlers = [
  http.get(route('/alumnos/email-disponible'), async ({ request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const url = new URL(request.url)
    const email = url.searchParams.get('email') ?? ''
    return respond({
      disponible: !emailTomado(email, url.searchParams.get('excluirId') ?? undefined),
    })
  }),

  http.get(route('/alumnos'), async ({ request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    const { u } = a
    const sp = new URL(request.url).searchParams
    const q = (sp.get('q') ?? '').toLowerCase()
    const estado = sp.get('estado')
    const objetivo = sp.get('objetivo')
    const lista = myAlumnos(u).filter(
      (x) =>
        (u.rol !== 'ALUMNO' || x.id === u.alumnoId) &&
        (!q || x.nombre.toLowerCase().includes(q) || x.email.toLowerCase().includes(q)) &&
        (!estado || (estado === 'activo') === x.activo) &&
        (!objetivo || x.objetivo === objetivo),
    )
    return respond(lista.sort((x, y) => x.nombre.localeCompare(y.nombre)))
  }),

  http.get(route('/alumnos/:id'), async ({ params, request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    const x = alumnoPropio(a.u, params.id as string)
    return x ? respond(x) : fail(404, 'El alumno no existe.')
  }),

  http.post(route('/alumnos'), async ({ request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const { u } = a
    const body = (await request.json()) as Alumno
    if (emailTomado(body.email))
      return fail(409, 'Ya hay un alumno o usuario con este correo.', 'email')
    const nuevo: Alumno = {
      ...body,
      id: uid('a'),
      entrenadorId: u.id,
      activo: true,
      invitado: false,
      creadoEn: hoyISO(),
    }
    db.alumnos.push(nuevo)
    auditar(u, 'alta_alumno', `Alta de ${nuevo.nombre}`)
    persist()
    return respond(nuevo, 201)
  }),

  http.put(route('/alumnos/:id'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const actual = alumnoPropio(a.u, params.id as string)
    if (!actual) return fail(404, 'El alumno no existe.')
    const body = (await request.json()) as Alumno
    if (emailTomado(body.email, actual.id))
      return fail(409, 'Ya hay un alumno o usuario con este correo.', 'email')
    Object.assign(actual, body, { id: actual.id, entrenadorId: actual.entrenadorId })
    auditar(a.u, 'edicion_alumno', `Edición de ${actual.nombre}`)
    persist()
    return respond(actual)
  }),

  http.patch(route('/alumnos/:id/estado'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const x = alumnoPropio(a.u, params.id as string)
    if (!x) return fail(404, 'El alumno no existe.')
    x.activo = ((await request.json()) as { activo: boolean }).activo
    auditar(
      a.u,
      x.activo ? 'reactivacion_alumno' : 'baja_alumno',
      `${x.activo ? 'Reactivación' : 'Baja'} de ${x.nombre}`,
    )
    persist()
    return respond(x)
  }),

  http.post(route('/alumnos/:id/invitar'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const x = alumnoPropio(a.u, params.id as string)
    if (!x) return fail(404, 'El alumno no existe.')
    const token = uid('inv')
    db.invitaciones = db.invitaciones.filter((i) => i.alumnoId !== x.id)
    db.invitaciones.push({ token, alumnoId: x.id, expiraEn: addDays(hoyISO(), 7) })
    x.invitado = true
    auditar(a.u, 'invitacion', `Invitación enviada a ${x.nombre}`)
    persist()
    return respond({ enlace: `${location.origin}/invitacion/${token}`, enviadoA: x.email })
  }),
]
