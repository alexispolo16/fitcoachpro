import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Rol } from '@/shared/types/common'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { HOME_BY_ROL, useAuth } from '../AuthContext'

/** Guard de rutas: exige sesión y el rol correcto; si no, redirige a su propio inicio. */
export function RequireRole({ role }: { role: Rol }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="p-6" role="status" aria-label="Cargando sesión">
        <Skeleton className="h-10 w-48" />
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user.rol !== role) return <Navigate to={HOME_BY_ROL[user.rol]} replace />
  return <Outlet />
}
