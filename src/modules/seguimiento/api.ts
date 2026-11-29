import { api, unwrap } from '@/shared/api/client'
import type { Medicion, MedicionInput } from './types'

export const seguimientoApi = {
  listar: (alumnoId: string) => unwrap<Medicion[]>(api.get(`/alumnos/${alumnoId}/mediciones`)),
  crear: (alumnoId: string, d: MedicionInput) =>
    unwrap<Medicion>(api.post(`/alumnos/${alumnoId}/mediciones`, d)),
  actualizar: (id: string, d: Partial<MedicionInput>) =>
    unwrap<Medicion>(api.patch(`/mediciones/${id}`, d)),
  eliminar: (id: string) => unwrap<{ ok: boolean }>(api.delete(`/mediciones/${id}`)),
}
