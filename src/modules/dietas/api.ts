import { api, unwrap } from '@/shared/api/client'
import type { PlanAlimentacion, PlanInput } from './types'

export const dietasApi = {
  listar: (alumnoId: string) => unwrap<PlanAlimentacion[]>(api.get(`/alumnos/${alumnoId}/dietas`)),
  crearVersion: (alumnoId: string, d: PlanInput) =>
    unwrap<PlanAlimentacion>(api.post(`/alumnos/${alumnoId}/dietas`, d)),
}
