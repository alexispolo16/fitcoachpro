import { z } from 'zod'

const email = z
  .string()
  .min(1, 'Escribe tu correo.')
  .email('Escribe un correo válido, por ejemplo nombre@correo.com.')

const password = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .regex(/[A-Za-z]/, 'Incluye al menos una letra.')
  .regex(/\d/, 'Incluye al menos un número.')

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Escribe tu contraseña.'),
})

export const registroSchema = z
  .object({
    nombre: z.string().trim().min(3, 'Escribe tu nombre completo.'),
    email,
    password,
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
