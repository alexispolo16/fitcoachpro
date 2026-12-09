import { http } from 'msw'
import { hoyISO } from '@/shared/utils/format'
import { db, persist, uid } from '../db'
import { avisar } from './eventos'
import { currentUser, fail, publicUser, respond, route, tokenFor } from './helpers'

const MSG_VENCIDA = 'Este enlace de invitación venció. Pide a tu entrenador que te envíe uno nuevo.'
const venció = (inv: { expiraEn?: string }) => !!inv.expiraEn && inv.expiraEn < hoyISO()

export const authHandlers = [
  http.post(route('/auth/login'), async ({ request }) => {
    const { email, password } = (await request.json()) as { email: string; password: string }
    const u = db.users.find((x) => x.email.toLowerCase() === email.toLowerCase())
    if (!u || u.password !== password) return fail(401, 'Correo o contraseña incorrectos.')
    return respond({ token: tokenFor(u), user: publicUser(u) })
  }),

  http.post(route('/auth/register'), async ({ request }) => {
    const { nombre, email, telefono, especialidad, password, planId } = (await request.json()) as {
      nombre: string
      email: string
      telefono?: string
      especialidad?: string
      password: string
      planId?: string
    }
    if (db.users.some((x) => x.email.toLowerCase() === email.toLowerCase()))
      return fail(409, 'Ya existe una cuenta con este correo.', 'email')
    const id = uid('t')
    const u = { id, nombre, email, password, rol: 'ENTRENADOR' as const }
    db.users.push(u)
    db.entrenadores.push({
      id,
      nombre,
      email,
      telefono,
      especialidad,
      planId: db.planes.some((p) => p.id === planId) ? planId! : 'plan-basico',
      estado: 'pendiente_pago' as const,
      creadoEn: new Date().toISOString().slice(0, 10),
    })
    persist()
    return respond({ token: tokenFor(u), user: publicUser(u) }, 201)
  }),

  http.post(route('/auth/forgot-password'), async () => respond({ ok: true })),

  http.get(route('/auth/me'), async ({ request }) => {
    const u = currentUser(request)
    return u ? respond(publicUser(u)) : fail(401, 'Sesión expirada.')
  }),

  http.get(route('/invitaciones/:token'), async ({ params }) => {
    const inv = db.invitaciones.find((i) => i.token === params.token)
    const a = db.alumnos.find((x) => x.id === inv?.alumnoId)
    if (!inv || !a) return fail(404, 'Este enlace de invitación no es válido o ya fue usado.')
    if (venció(inv)) return fail(410, MSG_VENCIDA)
    const t = db.users.find((x) => x.id === a.entrenadorId)
    return respond({ alumnoNombre: a.nombre, email: a.email, entrenadorNombre: t?.nombre ?? '' })
  }),

  http.post(route('/invitaciones/:token/aceptar'), async ({ params, request }) => {
    const { password, consentimiento } = (await request.json()) as {
      password: string
      consentimiento?: boolean
    }
    const inv = db.invitaciones.find((i) => i.token === params.token)
    const a = db.alumnos.find((x) => x.id === inv?.alumnoId)
    if (!inv || !a) return fail(404, 'Este enlace de invitación no es válido o ya fue usado.')
    if (venció(inv)) return fail(410, MSG_VENCIDA)
    if (consentimiento !== true)
      return fail(
        400,
        'Debes aceptar el tratamiento de tus datos de salud para activar tu acceso.',
        'consentimiento',
      )
    a.consentimientoDatosEn = hoyISO()
    let u = db.users.find((x) => x.alumnoId === a.id)
    if (u) u.password = password
    else {
      u = {
        id: uid('u'),
        nombre: a.nombre,
        email: a.email,
        password,
        rol: 'ALUMNO',
        alumnoId: a.id,
        entrenadorId: a.entrenadorId,
      }
      db.users.push(u)
    }
    db.invitaciones = db.invitaciones.filter((i) => i.token !== inv.token)
    avisar(
      a.entrenadorId,
      'acceso',
      `${a.nombre} activó su acceso`,
      'Ya puede ver su rutina, dieta y progreso.',
      `/app/alumnos/${a.id}`,
    )
    persist()
    return respond({ token: tokenFor(u), user: publicUser(u) })
  }),
]
