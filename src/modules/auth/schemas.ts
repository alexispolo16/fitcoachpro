import { z } from 'zod'
import { contrasena as password, correo as email, nombre } from '@/shared/utils/zod'

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Escribe tu contraseña.').max(64, 'Máximo 64 caracteres.'),
})

export const registroSchema = z
  .object({
    nombre: nombre('El nombre', 3, 80),
    email,
    password,
    planId: z.string().min(1, 'Elige un plan.'),
    confirmar: z.string().min(1, 'Repite la contraseña.'),
  })
  .refine((d) => d.password === d.confirmar, {
    path: ['confirmar'],
    message: 'Las contraseñas no coinciden.',
  })

export const recuperarSchema = z.object({ email })

export const invitacionSchema = z
  .object({ password, confirmar: z.string().min(1, 'Repite la contraseña.') })
  .refine((d) => d.password === d.confirmar, {
    path: ['confirmar'],
    message: 'Las contraseñas no coinciden.',
  })

export type LoginValues = z.infer<typeof loginSchema>
export type RegistroValues = z.infer<typeof registroSchema>
export type RecuperarValues = z.infer<typeof recuperarSchema>
export type InvitacionValues = z.infer<typeof invitacionSchema>
