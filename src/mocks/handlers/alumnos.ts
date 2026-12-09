import { http } from 'msw'
import type { Alumno } from '@/modules/alumnos/types'
import { addDays, hoyISO } from '@/shared/utils/format'
import { db, persist, uid } from '../db'
import { currentUser, fail, myAlumnos, respond, route } from './helpers'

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
    const url = new URL(request.url)
    const email = url.searchParams.get('email') ?? ''
    return respond({
      disponible: !emailTomado(email, url.searchParams.get('excluirId') ?? undefined),
    })
  }),

  http.get(route('/alumnos'), async ({ request }) => {
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    const sp = new URL(request.url).searchParams
    const q = (sp.get('q') ?? '').toLowerCase()
    const estado = sp.get('estado')
    const objetivo = sp.get('objetivo')
    const lista = myAlumnos(u).filter(
      (a) =>
        (!q || a.nombre.toLowerCase().includes(q) || a.email.toLowerCase().includes(q)) &&
        (!estado || (estado === 'activo') === a.activo) &&
        (!objetivo || a.objetivo === objetivo),
    )
    return respond(lista.sort((a, b) => a.nombre.localeCompare(b.nombre)))
  }),

  http.get(route('/alumnos/:id'), async ({ params }) => {
    const a = db.alumnos.find((x) => x.id === params.id)
    return a ? respond(a) : fail(404, 'El alumno no existe.')
  }),

  http.post(route('/alumnos'), async ({ request }) => {
    const u = currentUser(request)
    if (!u) return fail(401, 'Sesión expirada.')
    const body = (await request.json()) as Alumno
    if (emailTomado(body.email))
      return fail(409, 'Ya hay un alumno o usuario con este correo.', 'email')
    const a: Alumno = {
      ...body,
      id: uid('a'),
      entrenadorId: u.id,
      activo: true,
      invitado: false,
      creadoEn: new Date().toISOString().slice(0, 10),
    }
    db.alumnos.push(a)
    persist()
    return respond(a, 201)
  }),

  http.put(route('/alumnos/:id'), async ({ params, request }) => {
    const i = db.alumnos.findIndex((x) => x.id === params.id)
    if (i < 0) return fail(404, 'El alumno no existe.')
    const body = (await request.json()) as Alumno
    if (emailTomado(body.email, db.alumnos[i].id))
      return fail(409, 'Ya hay un alumno o usuario con este correo.', 'email')
    db.alumnos[i] = {
      ...db.alumnos[i],
      ...body,
      id: db.alumnos[i].id,
      entrenadorId: db.alumnos[i].entrenadorId,
    }
    persist()
    return respond(db.alumnos[i])
  }),

  http.patch(route('/alumnos/:id/estado'), async ({ params, request }) => {
    const a = db.alumnos.find((x) => x.id === params.id)
    if (!a) return fail(404, 'El alumno no existe.')
    a.activo = ((await request.json()) as { activo: boolean }).activo
    persist()
    return respond(a)
  }),

  http.post(route('/alumnos/:id/invitar'), async ({ params }) => {
    const a = db.alumnos.find((x) => x.id === params.id)
    if (!a) return fail(404, 'El alumno no existe.')
    const token = uid('inv')
    db.invitaciones = db.invitaciones.filter((i) => i.alumnoId !== a.id)
    db.invitaciones.push({ token, alumnoId: a.id, expiraEn: addDays(hoyISO(), 7) })
    a.invitado = true
    persist()
    return respond({ enlace: `${location.origin}/invitacion/${token}`, enviadoA: a.email })
  }),
]
