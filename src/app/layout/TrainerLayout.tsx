import { AlertTriangle, LogOut, Menu } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { CampanaAvisos } from '@/modules/avisos/CampanaAvisos'
import { useAuth } from '@/modules/auth/AuthContext'
import { useUsoPlan } from '@/modules/admin/hooks'
import { Logo } from '@/shared/components/Logo'
import { ThemeToggle } from '@/shared/components/ThemeToggle'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { cn } from '@/shared/utils/cn'
import { iniciales } from '@/shared/utils/format'
import { TRAINER_BOTTOM, TRAINER_NAV } from './nav'

const linkBase =
  'flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'

function PlanBanner() {
  const { data } = useUsoPlan()
  if (!data?.excedido) return null
  return (
    <div
      role="alert"
      className="flex items-start gap-3 border-b border-warning/40 bg-warning/10 px-4 py-3 text-sm"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      <p>
        <strong>Superaste el límite de tu plan {data.plan.nombre}</strong>: tienes{' '}
        {data.alumnosActivos} alumnos activos y el plan admite {data.limite}. Desactiva alumnos o
        pide un cambio de plan.
      </p>
    </div>
  )
}

export function TrainerLayout() {
  const { user, logout } = useAuth()
  const [more, setMore] = useState(false)
  const bottom = TRAINER_NAV.filter((n) => TRAINER_BOTTOM.includes(n.to))
  const rest = TRAINER_NAV.filter((n) => !TRAINER_BOTTOM.includes(n.to))

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="no-print sticky top-0 hidden h-dvh flex-col border-r bg-surface p-3 lg:flex">
        <Link to="/app" className="px-3 py-4">
          <Logo />
        </Link>
        <nav aria-label="Principal" className="mt-2 flex flex-1 flex-col gap-0.5">
          {TRAINER_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn(linkBase, isActive && 'bg-muted text-foreground')}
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
        <div className="flex items-center gap-2 border-t pt-3">
          <span className="grid size-9 place-items-center rounded-full bg-foreground text-xs font-bold text-background">
            {iniciales(user?.nombre ?? '')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user?.nombre}</p>
            <p className="text-xs text-muted-foreground">Entrenador</p>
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
          <CampanaAvisos />
          <ThemeToggle />
        </header>
        <div className="no-print">
          <PlanBanner />
        </div>
        <main className="page-pad mx-auto max-w-6xl px-4 py-5 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>

      <nav
        aria-label="Navegación móvil"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {bottom.map(({ to, label, icon: Icon, end }) => (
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
        <button
          type="button"
          onClick={() => setMore(true)}
          className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted-foreground"
        >
          <Menu className="size-5" aria-hidden />
          Más
        </button>
      </nav>

      <Dialog open={more} onOpenChange={setMore}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Más opciones</DialogTitle>
          </DialogHeader>
          <nav className="flex flex-col gap-1" aria-label="Más secciones">
            {rest.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} onClick={() => setMore(false)} className={linkBase}>
                <Icon className="size-5" aria-hidden />
                {label}
              </NavLink>
            ))}
            <button type="button" onClick={logout} className={cn(linkBase, 'text-destructive')}>
              <LogOut className="size-5" aria-hidden />
              Cerrar sesión
            </button>
          </nav>
        </DialogContent>
      </Dialog>
    </div>
  )
}
