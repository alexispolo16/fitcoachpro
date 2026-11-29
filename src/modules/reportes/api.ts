import { api, unwrap } from '@/shared/api/client'
import type { Comparativo, DashboardData } from './types'

export const reportesApi = {
  dashboard: () => unwrap<DashboardData>(api.get('/reportes/dashboard')),
  comparativo: (p: { alumnoId: string; desde: string; hasta: string }) =>
    unwrap<Comparativo>(api.get('/reportes/comparativo', { params: p })),
}
