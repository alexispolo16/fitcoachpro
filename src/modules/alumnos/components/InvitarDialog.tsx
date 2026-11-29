import { Check, Copy, Send } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { useInvitarAlumno } from '../hooks'
import type { Alumno } from '../types'

interface Props {
  alumno: Alumno | null
  onClose: () => void
}

/** Simula el envío: en producción el backend manda el correo; aquí mostramos el enlace. */
export function InvitarDialog({ alumno, onClose }: Props) {
  const invitar = useInvitarAlumno()
  const [copiado, setCopiado] = useState(false)

  const cerrar = () => {
    invitar.reset()
    setCopiado(false)
    onClose()
  }

  const enviar = () =>
    alumno && invitar.mutate(alumno.id, { onError: (e) => toast.error(errorMessage(e)) })

  const copiar = async () => {
    if (!invitar.data) return
    try {
      await navigator.clipboard.writeText(invitar.data.enlace)
      setCopiado(true)
    } catch {
      toast.error('No se pudo copiar. Selecciona el enlace y cópialo a mano.')
    }
  }

  return (
    <Dialog open={!!alumno} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invitar a {alumno?.nombre.split(' ')[0]}</DialogTitle>
          <DialogDescription>
            Le enviaremos un enlace a {alumno?.email} para que cree su contraseña y entre al portal.
          </DialogDescription>
        </DialogHeader>
        {invitar.data ? (
          <div className="space-y-3" role="status">
            <p className="flex items-center gap-2 text-sm font-semibold text-success">
              <Check className="size-4" /> Invitación enviada a {invitar.data.enviadoA}
            </p>
            <p className="text-xs text-muted-foreground">
              Modo simulado: este es el enlace que recibiría.
            </p>
            <div className="flex gap-2">
              <Input
                readOnly
                value={invitar.data.enlace}
                aria-label="Enlace de invitación"
                onFocus={(e) => e.target.select()}
              />
              <Button variant="outline" size="icon" onClick={copiar} aria-label="Copiar enlace">
                {copiado ? <Check className="size-4" /> : <Copy className="size-4" />}
              </Button>
            </div>
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={cerrar}>
            {invitar.data ? 'Listo' : 'Cancelar'}
          </Button>
          {!invitar.data && (
            <Button variant="accent" onClick={enviar} disabled={invitar.isPending}>
              <Send className="size-4" />
              {invitar.isPending
                ? 'Enviando…'
                : alumno?.invitado
                  ? 'Reenviar invitación'
                  : 'Enviar invitación'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
