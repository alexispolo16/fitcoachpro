import { api, unwrap } from '@/shared/api/client'
import type { InvitacionInfo, SesionAuth } from './types'
import type { Usuario } from '@/shared/types/common'

export const authApi = {
  login: (d: { email: string; password: string }) => unwrap<SesionAuth>(api.post('/auth/login', d)),
  register: (d: {
    nombre: string
    email: string
    telefono: string
    especialidad: string
    password: string
    planId: string
  }) => unwrap<SesionAuth>(api.post('/auth/register', d)),
  forgot: (d: { email: string }) => unwrap<{ ok: boolean }>(api.post('/auth/forgot-password', d)),
  me: () => unwrap<Usuario>(api.get('/auth/me')),
  invitacion: (token: string) => unwrap<InvitacionInfo>(api.get(`/invitaciones/${token}`)),
  aceptarInvitacion: (token: string, password: string) =>
    unwrap<SesionAuth>(
      api.post(`/invitaciones/${token}/aceptar`, { password, consentimiento: true }),
    ),
}
