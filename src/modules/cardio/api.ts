import { api, unwrap } from '@/shared/api/client'
import type { CardioInput, SesionCardio } from './types'

export const cardioApi = {
  listar: (alumnoId: string) => unwrap<SesionCardio[]>(api.get(`/alumnos/${alumnoId}/cardio`)),
  crear: (alumnoId: string, d: CardioInput) =>
    unwrap<SesionCardio>(api.post(`/alumnos/${alumnoId}/cardio`, d)),
  eliminar: (id: string) => unwrap<{ ok: boolean }>(api.delete(`/cardio/${id}`)),
}
