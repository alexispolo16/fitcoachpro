import { AlertTriangle, Check, Power, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { DataState } from '@/shared/components/DataState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Select } from '@/shared/components/ui/input'
import { formatFecha } from '@/shared/utils/format'
import { useCambiarEstado, useCambiarPlan, useEntrenadores, usePlanes } from '../hooks'
import { ESTADO_LABEL, type EstadoEntrenador } from '../types'

const VARIANT = {
  pendiente_pago: 'default',
  por_verificar: 'warning',
  activo: 'success',
  suspendido: 'danger',
} as const

type Filtro = 'todos' | EstadoEntrenador
const FILTROS: Filtro[] = ['todos', 'por_verificar', 'pendiente_pago', 'activo', 'suspendido']

export default function EntrenadoresPage() {
  const query = useEntrenadores()
  const planes = usePlanes()
  const cambiar = useCambiarPlan()
  const estado = useCambiarEstado()
  const [filtro, setFiltro] = useState<Filtro>('todos')

  const aplicar = (id: string, nuevo: EstadoEntrenador, msg: string) =>
    estado.mutate(
      { id, estado: nuevo },
      {
        onSuccess: () => toast.success(msg),
        onError: (err) => toast.error(errorMessage(err)),
      },
    )

  return (
    <>
      <PageHeader
        title="Entrenadores"
        description="Aprobación de pagos, plan asignado y uso del límite de alumnos."
      />
      <DataState
        query={query}
        empty={<p className="text-center text-muted-foreground">No hay entrenadores.</p>}
      >
        {(todos) => {
          const lista = filtro === 'todos' ? todos : todos.filter((e) => e.estado === filtro)
          const cuenta = (f: Filtro) =>
            f === 'todos' ? todos.length : todos.filter((e) => e.estado === f).length
          return (
            <>
              <div
                className="mb-3 flex flex-wrap gap-2"
                role="group"
                aria-label="Filtrar por estado"
              >
                {FILTROS.map((f) => (
                  <Button
                    key={f}
                    size="sm"
                    variant={filtro === f ? 'default' : 'outline'}
                    aria-pressed={filtro === f}
                    onClick={() => setFiltro(f)}
                  >
                    {f === 'todos' ? 'Todos' : ESTADO_LABEL[f]} ({cuenta(f)})
                  </Button>
                ))}
              </div>
              {lista.length === 0 && (
                <p className="rounded-lg border p-6 text-center text-muted-foreground">
                  Ningún entrenador en este estado.
                </p>
              )}
              <ul className="divide-y rounded-lg border bg-surface empty:hidden">
                {lista.map((e) => {
                  const plan = planes.data?.find((p) => p.id === e.planId)
                  const excedido = plan ? e.alumnosActivos > plan.limiteAlumnos : false
                  return (
                    <li key={e.id} className="flex flex-wrap items-center gap-3 p-4">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                          {e.nombre}
                          <Badge variant={VARIANT[e.estado]}>{ESTADO_LABEL[e.estado]}</Badge>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {e.email} · desde {formatFecha(e.creadoEn)}
                        </p>
                        {(e.especialidad || e.telefono) && (
                          <p className="text-xs text-muted-foreground">
                            {[e.especialidad, e.telefono].filter(Boolean).join(' · ')}
                          </p>
                        )}
                        {e.estado === 'pendiente_pago' && e.pagoRechazado && (
                          <p className="text-xs font-medium text-destructive">
                            Último comprobante rechazado
                          </p>
                        )}
                        {e.referenciaPago && (
                          <p className="text-xs text-muted-foreground">
                            Comprobante: <span className="font-medium">{e.referenciaPago}</span>
                            {e.pagoReportadoEn && ` · ${formatFecha(e.pagoReportadoEn)}`}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="num text-3xl leading-none">
                          {e.alumnosActivos}
                          <span className="text-base text-muted-foreground">
                            {' '}
                            / {plan?.limiteAlumnos ?? '—'}
                          </span>
                        </p>
                        {excedido && (
                          <Badge variant="warning" className="mt-1">
                            <AlertTriangle className="mr-1 size-3" aria-hidden />
                            Supera el límite
                          </Badge>
                        )}
                      </div>
                      <Select
                        aria-label={`Plan de ${e.nombre}`}
                        className="w-36"
                        value={e.planId}
                        onChange={(ev) =>
                          cambiar.mutate(
                            { id: e.id, planId: ev.target.value },
                            {
                              onSuccess: () => toast.success('Plan actualizado'),
                              onError: (err) => toast.error(errorMessage(err)),
                            },
                          )
                        }
                      >
                        {planes.data?.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre}
                          </option>
                        ))}
                      </Select>
                      <div className="flex gap-2">
                        {e.estado !== 'activo' && (
                          <Button
                            size="sm"
                            variant="accent"
                            disabled={estado.isPending}
                            onClick={() =>
                              aplicar(
                                e.id,
                                'activo',
                                e.estado === 'suspendido' ? 'Cuenta reactivada' : 'Pago aprobado',
                              )
                            }
                          >
                            <Check className="mr-1 size-4" aria-hidden />
                            {e.estado === 'suspendido' ? 'Activar' : 'Aprobar'}
                          </Button>
                        )}
                        {e.estado === 'por_verificar' && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={estado.isPending}
                            onClick={() => aplicar(e.id, 'pendiente_pago', 'Comprobante rechazado')}
                          >
                            <X className="mr-1 size-4" aria-hidden />
                            Rechazar
                          </Button>
                        )}
                        {e.estado !== 'suspendido' && e.estado !== 'por_verificar' && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={estado.isPending}
                            onClick={() => aplicar(e.id, 'suspendido', 'Cuenta desactivada')}
                          >
                            <Power className="mr-1 size-4" aria-hidden />
                            Desactivar
                          </Button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          )
        }}
      </DataState>
    </>
  )
}
