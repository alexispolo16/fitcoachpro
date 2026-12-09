import { http } from 'msw'
import { db } from '../db'
import { auth, respond, route } from './helpers'

export const auditoriaHandlers = [
  http.get(route('/auditoria'), async ({ request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    return respond(
      db.auditoria
        .filter((r) => r.entrenadorId === a.u.id)
        .sort((x, y) => y.fecha.localeCompare(x.fecha))
        .slice(0, 200),
    )
  }),
]
