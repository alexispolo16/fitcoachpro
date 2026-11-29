import { api, unwrap } from '@/shared/api/client'
import type { Insignia, Reto, RetoInput } from './types'

export const retosApi = {
  listar: (alumnoId?: string) => unwrap<Reto[]>(api.get('/retos', { params: { alumnoId } })),
  crear: (d: RetoInput) => unwrap<Reto>(api.post('/retos', d)),
  actualizar: (id: string, d: Partial<Reto>) => unwrap<Reto>(api.put(`/retos/${id}`, d)),
  progreso: (id: string, valorActual: number) =>
    unwrap<Reto>(api.patch(`/retos/${id}/progreso`, { valorActual })),
  eliminar: (id: string) => unwrap<{ ok: boolean }>(api.delete(`/retos/${id}`)),
  insignias: (alumnoId?: string) =>
    unwrap<Insignia[]>(api.get('/insignias', { params: { alumnoId } })),
}
