import { api, unwrap } from '@/shared/api/client'
import type { RegistroAuditoria } from './types'

export const auditoriaApi = {
  listar: () => unwrap<RegistroAuditoria[]>(api.get('/auditoria')),
}
