import { Copy, LogOut, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useDatosBancarios, usePlanes, useReportarPago } from '@/modules/admin/hooks'
import { ESTADO_LABEL } from '@/modules/admin/types'
import { errorMessage } from '@/shared/api/client'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { formatUSD } from '@/shared/utils/format'
import { Navigate } from 'react-router-dom'
import { AuthShell } from '../components/AuthShell'
import { useAuth } from '../AuthContext'

function copiar(texto: string) {
  navigator.clipboard
    ?.writeText(texto)
    .then(() => toast.success('Copiado'))
    .catch(() => toast.error('No se pudo copiar'))
}

export default function PagoPage() {
  const { user, refresh, logout } = useAuth()
  const banco = useDatosBancarios()
  const planes = usePlanes()
  const reportar = useReportarPago()
  const [referencia, setReferencia] = useState('')

  const estado = user?.estado ?? 'activo'
  const plan = planes.data?.find((p) => p.id === user?.planId)

  // Mientras espera la aprobación, consulta el estado cada 10 s.
  useEffect(() => {
    if (estado === 'activo') return
    const t = setInterval(() => void refresh(), 10_000)
    return () => clearInterval(t)
  }, [estado, refresh])

  if (estado === 'activo') return <Navigate to="/app" replace />

  const suspendido = estado === 'suspendido'
  const porVerificar = estado === 'por_verificar'

  return (
    <AuthShell
      title={suspendido ? 'Cuenta suspendida' : 'Activa tu cuenta'}
      subtitle={
        suspendido
          ? 'Tu acceso está desactivado. Escribe a soporte o realiza el pago pendiente.'
          : porVerificar
            ? 'Recibimos tu comprobante. Un administrador verificará la transferencia.'
            : user?.pagoRechazado
              ? 'Tu último comprobante no pudo verificarse. Revisa los datos y envíalo de nuevo.'
              : 'Realiza la transferencia y envía el número de comprobante.'
      }
      footer={
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-1 font-semibold text-foreground underline"
        >
          <LogOut className="size-3.5" aria-hidden /> Cerrar sesión
        </button>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border bg-surface p-3">
          <div>
            <p className="text-xs text-muted-foreground">Plan seleccionado</p>
            <p className="font-semibold">{plan?.nombre ?? '—'}</p>
          </div>
          <div className="text-right">
            <p className="num text-3xl leading-none">
              {plan ? formatUSD(plan.precioMensual) : '—'}
            </p>
            <Badge variant={suspendido ? 'danger' : porVerificar ? 'warning' : 'default'}>
              {ESTADO_LABEL[estado]}
            </Badge>
          </div>
        </div>

        {banco.data && (
          <dl className="space-y-2 rounded-lg border bg-surface p-3 text-sm">
            {(
              [
                ['Banco', banco.data.banco],
                ['Tipo de cuenta', banco.data.tipoCuenta],
                ['Nº de cuenta', banco.data.numeroCuenta],
                ['Titular', banco.data.titular],
                ['Identificación', banco.data.identificacion],
                ['Enviar comprobante a', banco.data.email],
              ] as const
            ).map(([l, v]) => (
              <div key={l} className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">{l}</dt>
                <dd className="flex items-center gap-1 font-medium">
                  {v}
                  <button
                    type="button"
                    onClick={() => copiar(v)}
                    aria-label={`Copiar ${l}`}
                    className="rounded p-1 text-muted-foreground hover:text-foreground"
                  >
                    <Copy className="size-3.5" aria-hidden />
                  </button>
                </dd>
              </div>
            ))}
          </dl>
        )}

        {!porVerificar && (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault()
              reportar.mutate(referencia, {
                onSuccess: () => {
                  toast.success('Comprobante enviado')
                  void refresh()
                },
                onError: (err) => toast.error(errorMessage(err)),
              })
            }}
          >
            <label htmlFor="ref" className="text-sm font-medium">
              Nº de comprobante o referencia
            </label>
            <Input
              id="ref"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              maxLength={40}
              placeholder="Ej. TRF-004821"
            />
            <Button
              type="submit"
              variant="accent"
              className="w-full"
              disabled={reportar.isPending || !referencia.trim()}
            >
              {reportar.isPending ? 'Enviando…' : 'Ya realicé la transferencia'}
            </Button>
          </form>
        )}

        <Button type="button" variant="outline" className="w-full" onClick={() => void refresh()}>
          <RefreshCw className="mr-2 size-4" aria-hidden /> Actualizar estado
        </Button>
      </div>
    </AuthShell>
  )
}
