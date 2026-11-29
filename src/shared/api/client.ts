import axios, { AxiosError } from 'axios'

export const TOKEN_KEY = 'fcp-token'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    const url = error.config?.url ?? ''
    if (error.response?.status === 401 && !url.startsWith('/auth/')) {
      localStorage.removeItem(TOKEN_KEY)
      if (!location.pathname.startsWith('/login')) location.assign('/login')
    }
    return Promise.reject(error)
  },
)

/** Mensaje legible en español a partir de cualquier error de la API. */
export function errorMessage(
  err: unknown,
  fallback = 'Ocurrió un error. Inténtalo de nuevo.',
): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined
    if (data?.message) return data.message
    if (!err.response) return 'No hay conexión con el servidor. Revisa tu internet.'
  }
  return fallback
}

export const unwrap = <T>(p: Promise<{ data: T }>) => p.then((r) => r.data)
