import { api, unwrap } from '@/shared/api/client'
import type { Aviso } from './types'

export const avisosApi = {
  listar: () => unwrap<Aviso[]>(api.get('/avisos')),
  leer: (id: string) => unwrap<{ ok: boolean }>(api.post(`/avisos/${encodeURIComponent(id)}/leer`)),
  leerTodos: () => unwrap<{ ok: boolean }>(api.post('/avisos/leer-todos')),
}
