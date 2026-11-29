import { http } from 'msw'
import type { PlanAlimentacion, PlanInput } from '@/modules/dietas/types'
import { db, persist, uid } from '../db'
import { respond, route } from './helpers'

export const dietasHandlers = [
  http.get(route('/alumnos/:id/dietas'), async ({ params }) =>
    respond(
      db.dietas
        .filter((d) => d.alumnoId === params.id)
        .sort((a, b) => b.mes.localeCompare(a.mes) || b.version - a.version),
    ),
  ),
  // Cada guardado crea una versión nueva del mes: nunca se sobrescribe el historial.
  http.post(route('/alumnos/:id/dietas'), async ({ params, request }) => {
    const body = (await request.json()) as PlanInput
    const previas = db.dietas.filter((d) => d.alumnoId === params.id && d.mes === body.mes)
    const plan: PlanAlimentacion = {
      id: uid('d'),
      alumnoId: params.id as string,
      mes: body.mes,
      version: previas.length ? Math.max(...previas.map((p) => p.version)) + 1 : 1,
      motivoCambio: body.motivoCambio,
      creadoEn: new Date().toISOString().slice(0, 10),
      comidas: body.comidas,
    }
    db.dietas.push(plan)
    persist()
    return respond(plan, 201)
  }),
]
