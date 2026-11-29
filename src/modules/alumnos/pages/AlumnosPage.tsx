import { Mail, Pencil, Plus, Power, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input, Select } from '@/shared/components/ui/input'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { Avatar } from '../components/Avatar'
import { InvitarDialog } from '../components/InvitarDialog'
import { useAlumnos, useCambiarEstadoAlumno } from '../hooks'
import { OBJETIVOS, type Alumno, type FiltrosAlumnos } from '../types'

export default function AlumnosPage() {
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState<FiltrosAlumnos['estado']>('')
  const [objetivo, setObjetivo] = useState<FiltrosAlumnos['objetivo']>('')
  const debounced = useDebounce(q)
  const hayFiltros = !!(q || estado || objetivo)

  const query = useAlumnos({ q: debounced, estado, objetivo })
  const cambiar = useCambiarEstadoAlumno()
  const [aCambiar, setACambiar] = useState<Alumno | null>(null)
  const [aInvitar, setAInvitar] = useState<Alumno | null>(null)

  const confirmar = () => {
    if (!aCambiar) return
    cambiar.mutate(
      { id: aCambiar.id, activo: !aCambiar.activo },
      {
        onSuccess: () => {
          toast.success(aCambiar.activo ? 'Alumno desactivado' : 'Alumno reactivado')
          setACambiar(null)
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    )
  }

  return (
    <>
      <PageHeader
        title="Alumnos"
        description="Tu cartera de alumnos, sus objetivos y estado."
        actions={
          <Button asChild variant="accent">
            <Link to="/app/alumnos/nuevo">
              <Plus className="size-4" /> Nuevo alumno
            </Link>
          </Button>
        }
      />

      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_10rem_13rem]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Buscar alumno por nombre o correo"
            placeholder="Buscar por nombre o correo"
            className="pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Select
          aria-label="Filtrar por estado"
          value={estado}
          onChange={(e) => setEstado(e.target.value as FiltrosAlumnos['estado'])}
        >
          <option value="">Todos los estados</option>
          <option value="activo">Activos</option>
          <option value="inactivo">Inactivos</option>
        </Select>
        <Select
          aria-label="Filtrar por objetivo"
          value={objetivo}
          onChange={(e) => setObjetivo(e.target.value as FiltrosAlumnos['objetivo'])}
        >
          <option value="">Todos los objetivos</option>
          {Object.entries(OBJETIVOS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </div>

      <DataState
        query={query}
        empty={
          hayFiltros ? (
            <EmptyState
              title="Sin resultados"
              description="Ningún alumno coincide con esa búsqueda o filtros."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setQ('')
                    setEstado('')
                    setObjetivo('')
                  }}
                >
                  Limpiar filtros
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="Aún no tienes alumnos"
              description="Crea tu primer alumno para empezar a registrar medidas, rutinas y dietas."
              action={
                <Button asChild variant="accent">
                  <Link to="/app/alumnos/nuevo">Crear alumno</Link>
                </Button>
              }
            />
          )
        }
      >
        {(alumnos) => (
          <ul className="divide-y rounded-lg border bg-surface">
            {alumnos.map((a) => (
              <li key={a.id} className="flex items-center gap-3 p-3">
                <Avatar nombre={a.nombre} />
                <Link to={`/app/alumnos/${a.id}`} className="min-w-0 flex-1 rounded-md">
                  <p className="truncate font-semibold">{a.nombre}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.email}</p>
                </Link>
                <Badge className="hidden sm:inline-flex">{OBJETIVOS[a.objetivo]}</Badge>
                <Badge variant={a.activo ? 'success' : 'default'}>
                  {a.activo ? 'Activo' : 'Inactivo'}
                </Badge>
                <div className="flex">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Invitar a ${a.nombre}`}
                    onClick={() => setAInvitar(a)}
                  >
                    <Mail className="size-4" />
                  </Button>
                  <Button asChild variant="ghost" size="icon" aria-label={`Editar a ${a.nombre}`}>
                    <Link to={`/app/alumnos/${a.id}/editar`}>
                      <Pencil className="size-4" />
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`${a.activo ? 'Desactivar' : 'Reactivar'} a ${a.nombre}`}
                    onClick={() => setACambiar(a)}
                  >
                    <Power className="size-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </DataState>

      <ConfirmDialog
        open={!!aCambiar}
        onOpenChange={(o) => !o && setACambiar(null)}
        title={
          aCambiar?.activo
            ? `¿Desactivar a ${aCambiar?.nombre}?`
            : `¿Reactivar a ${aCambiar?.nombre}?`
        }
        description={
          aCambiar?.activo
            ? 'Dejará de contar en el límite de tu plan y de aparecer en el panel. Su historial se conserva.'
            : 'Volverá a contar en el límite de tu plan y a aparecer en el panel.'
        }
        confirmLabel={aCambiar?.activo ? 'Desactivar' : 'Reactivar'}
        destructive={aCambiar?.activo}
        loading={cambiar.isPending}
        onConfirm={confirmar}
      />
      <InvitarDialog alumno={aInvitar} onClose={() => setAInvitar(null)} />
    </>
  )
}
