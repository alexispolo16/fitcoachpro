import { Copy, Pencil, Plus, Trash2, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { nombreDia } from '@/shared/utils/format'
import { newId } from '@/shared/utils/id'
import { AsignarDialog } from '../components/AsignarDialog'
import { useEliminarRutina, useGuardarRutina, useRutinas } from '../hooks'
import type { Rutina } from '../types'

export default function RutinasPage() {
  const query = useRutinas()
  const eliminar = useEliminarRutina()
  const duplicar = useGuardarRutina()
  const [aAsignar, setAAsignar] = useState<Rutina | null>(null)
  const [aBorrar, setABorrar] = useState<Rutina | null>(null)

  const copiar = (r: Rutina) =>
    duplicar.mutate(
      {
        nombre: `${r.nombre} (copia)`,
        descripcion: r.descripcion,
        esPlantilla: r.esPlantilla,
        dias: r.dias.map((d) => ({
          ...d,
          id: newId(),
          ejercicios: d.ejercicios.map((e) => ({ ...e, id: newId() })),
        })),
      },
      {
        onSuccess: () => toast.success('Rutina duplicada'),
        onError: (e) => toast.error(errorMessage(e)),
      },
    )

  return (
    <>
      <PageHeader
        title="Rutinas"
        description="Arma rutinas por día, guárdalas como plantilla y asígnalas a tus alumnos."
        actions={
          <Button asChild variant="accent">
            <Link to="/app/rutinas/nueva">
              <Plus className="size-4" /> Nueva rutina
            </Link>
          </Button>
        }
      />
      <DataState
        query={query}
        empty={
          <EmptyState
            title="Aún no tienes rutinas"
            description="Crea tu primera rutina con el constructor por días."
            action={
              <Button asChild variant="accent">
                <Link to="/app/rutinas/nueva">Crear rutina</Link>
              </Button>
            }
          />
        }
      >
        {(rutinas) => (
          <ul className="grid gap-3 md:grid-cols-2">
            {rutinas.map((r) => (
              <li key={r.id} className="flex flex-col rounded-lg border bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-2xl font-semibold leading-tight">{r.nombre}</h2>
                  {r.esPlantilla && <Badge variant="accent">Plantilla</Badge>}
                </div>
                {r.descripcion && (
                  <p className="mt-1 text-sm text-muted-foreground">{r.descripcion}</p>
                )}
                <p className="mt-3 text-sm">
                  <span className="num text-xl">{r.dias.length}</span> días ·{' '}
                  <span className="num text-xl">
                    {r.dias.reduce((s, d) => s + d.ejercicios.length, 0)}
                  </span>{' '}
                  ejercicios
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {[...r.dias]
                    .sort((a, b) => a.diaSemana - b.diaSemana)
                    .map((d) => nombreDia(d.diaSemana).slice(0, 3))
                    .join(' · ')}
                </p>
                <div className="mt-4 flex flex-wrap gap-2 border-t pt-3">
                  <Button size="sm" variant="accent" onClick={() => setAAsignar(r)}>
                    <UserPlus className="size-4" /> Asignar
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/app/rutinas/${r.id}`}>
                      <Pencil className="size-4" /> Editar
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copiar(r)}
                    disabled={duplicar.isPending}
                  >
                    <Copy className="size-4" /> Duplicar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto"
                    aria-label={`Eliminar ${r.nombre}`}
                    onClick={() => setABorrar(r)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </DataState>
      <AsignarDialog rutina={aAsignar} onClose={() => setAAsignar(null)} />
      <ConfirmDialog
        open={!!aBorrar}
        onOpenChange={(o) => !o && setABorrar(null)}
        title={`¿Eliminar ${aBorrar?.nombre}?`}
        description="También se quitarán sus asignaciones a los alumnos. El historial de sesiones se conserva."
        confirmLabel="Eliminar"
        destructive
        loading={eliminar.isPending}
        onConfirm={() =>
          aBorrar &&
          eliminar.mutate(aBorrar.id, {
            onSuccess: () => {
              toast.success('Rutina eliminada')
              setABorrar(null)
            },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  )
}
