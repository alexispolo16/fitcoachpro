import { LogOut } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { CampanaAvisos } from '@/modules/avisos/CampanaAvisos'
import { useAuth } from '@/modules/auth/AuthContext'
import { Logo } from '@/shared/components/Logo'
import { ThemeToggle } from '@/shared/components/ThemeToggle'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/utils/cn'

const tab = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex min-h-11 items-center border-b-2 border-transparent px-3 text-sm font-semibold text-muted-foreground hover:text-foreground',
    isActive && 'border-accent text-foreground',
  )

export function AdminLayout() {
  const { logout } = useAuth()
  return (
    <div className="min-h-dvh">
      <header className="border-b bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2">
          <Logo />
          <div className="flex items-center">
            <span className="mr-2 rounded-sm bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
              ADMIN
            </span>
            <CampanaAvisos />
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={logout} aria-label="Cerrar sesión">
              <LogOut className="size-5" />
            </Button>
          </div>
        </div>
        <nav aria-label="Administración" className="mx-auto flex max-w-5xl px-2">
          <NavLink to="/admin/planes" className={tab}>
            Planes
          </NavLink>
          <NavLink to="/admin/entrenadores" className={tab}>
            Entrenadores
          </NavLink>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
