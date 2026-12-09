import { useQuery } from '@tanstack/react-query'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Badge } from '@/shared/components/ui/badge'
import { formatFecha } from '@/shared/utils/format'
import { auditoriaApi } from '../api'
import { ACCION_LABEL } from '../types'

/** Historial de acciones críticas con usuario, fecha y hora (RNF11). */
export default function ActividadPage() {
  const query = useQuery({ queryKey: ['auditoria'], queryFn: auditoriaApi.listar })
  return (
    <>
      <PageHeader
        title="Actividad"
        description="Registro de altas y bajas de alumnos, invitaciones, asignaciones y cambios de dieta."
      />
      <DataState
        query={query}
        empty={
          <EmptyState
            title="Aún no hay actividad"
            description="Aquí verás quién hizo cada cambio importante y cuándo."
          />
        }
      >
        {(lista) => (
          <ul className="divide-y rounded-lg border bg-surface">
            {lista.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3">
                <Badge>{ACCION_LABEL[r.accion]}</Badge>
                <span className="min-w-0 flex-1 text-sm">{r.detalle}</span>
                <span className="text-xs text-muted-foreground">
                  {r.usuarioNombre} · {formatFecha(r.fecha)} {r.fecha.slice(11, 16)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DataState>
    </>
  )
}
