import type { ReactNode } from 'react'
import { Logo } from '@/shared/components/Logo'
import { ThemeToggle } from '@/shared/components/ThemeToggle'

interface Props {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthShell({ title, subtitle, children, footer }: Props) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-foreground p-10 text-background lg:flex lg:flex-col lg:justify-between">
        <span className="inline-flex items-center gap-2 font-display text-xl font-bold uppercase tracking-wide">
          <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
            <rect x="3" y="6" width="26" height="5" rx="1.5" fill="currentColor" />
            <rect x="3" y="14" width="18" height="5" rx="1.5" fill="currentColor" />
            <rect x="3" y="22" width="26" height="5" rx="1.5" className="fill-accent" />
          </svg>
          FitCoach Pro
        </span>
        <div>
          <p className="font-display text-7xl font-bold uppercase leading-[0.9]">
            Series.
            <br />
            Repeticiones.
            <br />
            <span className="text-accent">Resultados.</span>
          </p>
          <p className="mt-6 max-w-sm text-background/70">
            Alumnos, rutinas, dietas y progreso en una sola planilla. Menos papeles, más tiempo en
            la sala.
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-4 border-t border-background/20 pt-6">
          {[
            ['4×10', 'Series × reps'],
            ['90 s', 'Descanso'],
            ['+2,5 kg', 'Carga semanal'],
          ].map(([v, l]) => (
            <div key={l}>
              <dt className="text-xs text-background/60">{l}</dt>
              <dd className="num text-3xl">{v}</dd>
            </div>
          ))}
        </dl>
      </aside>
      <main className="flex flex-col px-4 py-6 sm:px-10">
        <div className="flex items-center justify-between lg:justify-end">
          <Logo className="lg:hidden" />
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">
          <h1 className="font-display text-4xl font-bold uppercase leading-none">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
        </div>
      </main>
    </div>
  )
}
