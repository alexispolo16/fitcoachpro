import { useQueryClient } from '@tanstack/react-query'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { TOKEN_KEY } from '@/shared/api/client'
import type { Rol, Usuario } from '@/shared/types/common'
import { authApi } from './api'
import type { SesionAuth } from './types'

interface AuthState {
  user: Usuario | null
  loading: boolean
  setSession: (s: SesionAuth) => void
  /** Vuelve a leer el usuario (p. ej. cuando el admin aprueba el pago). */
  refresh: () => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export const HOME_BY_ROL: Record<Rol, string> = {
  ENTRENADOR: '/app',
  ALUMNO: '/alumno',
  ADMIN: '/admin',
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [user, setUser] = useState<Usuario | null>(null)
  const [loading, setLoading] = useState(() => !!localStorage.getItem(TOKEN_KEY))

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return
    authApi
      .me()
      .then(setUser)
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false))
  }, [])

  const setSession = useCallback(
    (s: SesionAuth) => {
      localStorage.setItem(TOKEN_KEY, s.token)
      qc.clear()
      setUser(s.user)
    },
    [qc],
  )

  const refresh = useCallback(async () => {
    try {
      setUser(await authApi.me())
    } catch {
      /* sin red: se conserva el estado actual */
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    qc.clear()
    setUser(null)
  }, [qc])

  const value = useMemo(
    () => ({ user, loading, setSession, refresh, logout }),
    [user, loading, setSession, refresh, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
