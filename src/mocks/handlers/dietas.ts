import { http } from 'msw'
import type { PlanAlimentacion, PlanInput } from '@/modules/dietas/types'
import { formatMes, hoyISO } from '@/shared/utils/format'
import { db, persist, uid } from '../db'
import { alumnoPropio, auth, fail, respond, route } from './helpers'
import { auditar, avisar, usuarioDeAlumno } from './eventos'

export const dietasHandlers = [
  http.get(route('/alumnos/:id/dietas'), async ({ params, request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    if (!alumnoPropio(a.u, params.id as string)) return fail(404, 'El alumno no existe.')
    return respond(
      db.dietas
        .filter((d) => d.alumnoId === params.id)
        .sort((x, y) => y.mes.localeCompare(x.mes) || y.version - x.version),
    )
  }),
  // Cada guardado crea una versión nueva del mes: nunca se sobrescribe el historial.
  http.post(route('/alumnos/:id/dietas'), async ({ params, request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const al = alumnoPropio(a.u, params.id as string)
    if (!al) return fail(404, 'El alumno no existe.')
    const body = (await request.json()) as PlanInput
    const previas = db.dietas.filter((d) => d.alumnoId === params.id && d.mes === body.mes)
    const plan: PlanAlimentacion = {
      id: uid('d'),
      alumnoId: params.id as string,
      mes: body.mes,
      version: previas.length ? Math.max(...previas.map((p) => p.version)) + 1 : 1,
      motivoCambio: body.motivoCambio,
      creadoEn: hoyISO(),
      comidas: body.comidas,
    }
    db.dietas.push(plan)
    auditar(
      a.u,
      'cambio_dieta',
      `${plan.version > 1 ? 'Nueva versión' : 'Plan'} de ${formatMes(plan.mes)} de ${al.nombre}: ${plan.motivoCambio}`,
    )
    avisar(
      usuarioDeAlumno(al.id)?.id,
      'dieta',
      plan.version > 1 ? 'Tu dieta se actualizó' : 'Nuevo plan de alimentación',
      `${formatMes(plan.mes)} · versión ${plan.version}`,
      '/alumno/dieta',
    )
    persist()
    return respond(plan, 201)
  }),
]
