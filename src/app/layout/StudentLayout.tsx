import { LogOut } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { CampanaAvisos } from '@/modules/avisos/CampanaAvisos'
import { useAuth } from '@/modules/auth/AuthContext'
import { Logo } from '@/shared/components/Logo'
import { ThemeToggle } from '@/shared/components/ThemeToggle'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/utils/cn'
import { iniciales } from '@/shared/utils/format'
import { STUDENT_NAV } from './nav'

const linkBase =
  'flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'

/** Portal web del alumno: barra lateral en escritorio y navegación inferior en móvil. */
export function StudentLayout() {
  const { user, logout } = useAuth()
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="no-print sticky top-0 hidden h-dvh flex-col border-r bg-surface p-3 lg:flex">
        <Link to="/alumno" className="px-3 py-4">
          <Logo />
        </Link>
        <nav aria-label="Principal" className="mt-2 flex flex-1 flex-col gap-0.5">
          {STUDENT_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn(linkBase, isActive && 'bg-muted text-foreground')}
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn('size-5', isActive && 'text-accent')} aria-hidden />
                  {label === 'Entreno'
                    ? 'Mi entrenamiento'
                    : label === 'Inicio'
                      ? 'Mi resumen'
                      : label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2 border-t pt-3">
          <span className="grid size-9 place-items-center rounded-full bg-foreground text-xs font-bold text-background">
            {iniciales(user?.nombre ?? '')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user?.nombre}</p>
            <p className="text-xs text-muted-foreground">Alumno</p>
          </div>
          <CampanaAvisos />
          <ThemeToggle />
          <Button variant="ghost" size="icon" onClick={logout} aria-label="Cerrar sesión">
            <LogOut className="size-5" />
          </Button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b bg-background/95 px-4 py-2 backdrop-blur lg:hidden">
          <Logo />
          <div className="flex items-center">
            <CampanaAvisos />
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={logout} aria-label="Cerrar sesión">
              <LogOut className="size-5" />
            </Button>
          </div>
        </header>
        <main className="page-pad mx-auto max-w-6xl px-4 py-5 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>

      <nav
        aria-label="Navegación móvil"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {STUDENT_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted-foreground',
                isActive && 'text-foreground',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cn('size-5', isActive && 'text-accent')} aria-hidden />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
