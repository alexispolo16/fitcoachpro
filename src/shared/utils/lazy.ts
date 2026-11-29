import { lazy, type ComponentType } from 'react'

const CLAVE = 'fcp-recarga-modulo'

/**
 * `React.lazy` que se recupera de un módulo desfasado: si la descarga falla (pestaña abierta antes de
 * un despliegue o de reinstalar dependencias en desarrollo), recarga la página UNA vez para traer los
 * archivos nuevos. Si vuelve a fallar, el error llega al límite de errores normal.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyConReintento<T extends ComponentType<any>>(
  carga: () => Promise<{ default: T }>,
) {
  return lazy(() =>
    carga().then(
      (m) => {
        try {
          sessionStorage.removeItem(CLAVE)
        } catch {
          /* sin sessionStorage */
        }
        return m
      },
      (error: unknown) => {
        try {
          if (!sessionStorage.getItem(CLAVE)) {
            sessionStorage.setItem(CLAVE, '1')
            location.reload()
            return new Promise<never>(() => undefined) // la página se recarga: no resolvemos
          }
        } catch {
          /* sin sessionStorage: se propaga el error */
        }
        throw error
      },
    ),
  )
}
