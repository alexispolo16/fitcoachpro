import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { authApi } from './api'
import { HOME_BY_ROL, useAuth } from './AuthContext'

export function useLogin() {
  const { setSession } = useAuth()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (s) => {
      setSession(s)
      navigate(HOME_BY_ROL[s.user.rol], { replace: true })
    },
  })
}

export function useRegistro() {
  const { setSession } = useAuth()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: authApi.register,
    onSuccess: (s) => {
      setSession(s)
      navigate(HOME_BY_ROL[s.user.rol], { replace: true })
    },
  })
}

export const useRecuperar = () => useMutation({ mutationFn: authApi.forgot })

export const useInvitacion = (token: string) =>
  useQuery({
    queryKey: ['invitacion', token],
    queryFn: () => authApi.invitacion(token),
    retry: false,
  })

export function useAceptarInvitacion(token: string) {
  const { setSession } = useAuth()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: (password: string) => authApi.aceptarInvitacion(token, password),
    onSuccess: (s) => {
      setSession(s)
      navigate(HOME_BY_ROL[s.user.rol], { replace: true })
    },
  })
}
