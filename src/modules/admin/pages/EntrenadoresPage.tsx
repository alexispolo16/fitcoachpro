import { AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { DataState } from '@/shared/components/DataState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Badge } from '@/shared/components/ui/badge'
import { Select } from '@/shared/components/ui/input'
import { formatFecha } from '@/shared/utils/format'
import { useCambiarPlan, useEntrenadores, usePlanes } from '../hooks'

export default function EntrenadoresPage() {
  const query = useEntrenadores()
  const planes = usePlanes()
  const cambiar = useCambiarPlan()
  return (
    <>
      <PageHeader
        title="Entrenadores"
        description="Suscripciones activas y uso del límite de alumnos."
      />
      <DataState
        query={query}
        empty={<p className="text-center text-muted-foreground">No hay entrenadores.</p>}
      >
        {(lista) => (
          <ul className="divide-y rounded-lg border bg-surface">
            {lista.map((e) => {
              const plan = planes.data?.find((p) => p.id === e.planId)
              const excedido = plan ? e.alumnosActivos > plan.limiteAlumnos : false
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{e.nombre}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.email} · desde {formatFecha(e.creadoEn)}
                    </p>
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
                </li>
              )
            })}
          </ul>
        )}
      </DataState>
    </>
  )
}
