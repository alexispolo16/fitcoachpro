import { api, unwrap } from '@/shared/api/client'
import type { Entrenador, Plan, UsoPlan } from './types'

export const adminApi = {
  planes: () => unwrap<Plan[]>(api.get('/planes')),
  crearPlan: (d: Omit<Plan, 'id'>) => unwrap<Plan>(api.post('/admin/planes', d)),
  actualizarPlan: (id: string, d: Omit<Plan, 'id'>) =>
    unwrap<Plan>(api.put(`/admin/planes/${id}`, d)),
  entrenadores: () => unwrap<Entrenador[]>(api.get('/admin/entrenadores')),
  cambiarPlan: (id: string, planId: string) =>
    unwrap<Entrenador>(api.patch(`/admin/entrenadores/${id}/plan`, { planId })),
  miPlan: () => unwrap<UsoPlan>(api.get('/entrenadores/me/plan')),
}
