import {
  Activity,
  Bell,
  CalendarClock,
  CheckCheck,
  ClipboardList,
  CreditCard,
  Salad,
  Scale,
  Trophy,
  UserCheck,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { cn } from '@/shared/utils/cn'
import { hoyISO } from '@/shared/utils/format'
import { useAvisos, useLeerAviso, useLeerTodos } from './hooks'
import type { Aviso, TipoAviso } from './types'

const ICONO: Record<TipoAviso, LucideIcon> = {
  sesion: CalendarClock,
  rutina: ClipboardList,
  dieta: Salad,
  reto: Trophy,
  insignia: Trophy,
  medicion: Scale,
  asistencia: Activity,
  pago: CreditCard,
  acceso: UserCheck,
}

function cuando(fecha: string) {
  const dia = fecha.slice(0, 10)
  if (dia === hoyISO())
    return fecha.length > 10 && fecha.slice(11, 16) !== '00:00' ? fecha.slice(11, 16) : 'Hoy'
  const [y, m, d] = dia.split('-')
  return `${d}/${m}/${y}`
}

/** Campana con avisos y recordatorios (HU22): contador de no leídos y lista al abrirla. */
export function CampanaAvisos() {
  const [abierto, setAbierto] = useState(false)
  const navigate = useNavigate()
  const avisos = useAvisos()
  const leer = useLeerAviso()
  const leerTodos = useLeerTodos()
  const lista = avisos.data ?? []
  const sinLeer = lista.filter((a) => !a.leido).length

  const abrir = (a: Aviso) => {
    if (!a.leido) leer.mutate(a.id)
    if (a.enlace) {
      setAbierto(false)
      navigate(a.enlace)
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => setAbierto(true)}
        aria-label={sinLeer ? `Avisos: ${sinLeer} sin leer` : 'Avisos'}
      >
        <Bell className="size-5" />
        {sinLeer > 0 && (
          <span
            aria-hidden
            className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold leading-4 text-white"
          >
            {sinLeer > 9 ? '9+' : sinLeer}
          </span>
        )}
      </Button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Avisos y recordatorios</DialogTitle>
            <DialogDescription>
              {sinLeer ? `Tienes ${sinLeer} sin leer.` : 'Estás al día.'}
            </DialogDescription>
          </DialogHeader>
          {lista.length === 0 ? (
            <p className="rounded-md bg-muted p-4 text-center text-sm text-muted-foreground">
              Por ahora no hay avisos.
            </p>
          ) : (
            <>
              <ul className="divide-y rounded-lg border">
                {lista.map((a) => {
                  const Icono = ICONO[a.tipo]
                  return (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => abrir(a)}
                        className={cn(
                          'flex w-full items-start gap-3 p-3 text-left hover:bg-muted',
                          !a.leido && 'bg-accent/5',
                        )}
                      >
                        <Icono className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span
                            className={cn(
                              'block text-sm',
                              a.leido ? 'font-medium' : 'font-semibold',
                            )}
                          >
                            {a.titulo}
                          </span>
                          <span className="block text-xs text-muted-foreground">{a.detalle}</span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-muted-foreground">
                          {cuando(a.fecha)}
                          {!a.leido && (
                            <span className="size-2 rounded-full bg-accent" aria-label="Sin leer" />
                          )}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
              {sinLeer > 0 && (
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={leerTodos.isPending}
                  onClick={() => leerTodos.mutate()}
                >
                  <CheckCheck className="mr-2 size-4" aria-hidden /> Marcar todo como leído
                </Button>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
