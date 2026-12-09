import { ExternalLink, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { cn } from '@/shared/utils/cn'
import { EjercicioDialog } from '../components/EjercicioDialog'
import { useEjercicios, useEliminarEjercicio } from '../hooks'
import { EQUIPOS, GRUPOS, type Ejercicio, type GrupoMuscular } from '../types'

export default function EjerciciosPage() {
  const [grupo, setGrupo] = useState<GrupoMuscular | ''>('')
  const [q, setQ] = useState('')
  const debounced = useDebounce(q)
  const query = useEjercicios({ grupo, q: debounced })
  const eliminar = useEliminarEjercicio()
  const [editando, setEditando] = useState<Ejercicio | null>(null)
  const [abierto, setAbierto] = useState(false)
  const [aBorrar, setABorrar] = useState<Ejercicio | null>(null)

  const abrir = (e: Ejercicio | null) => {
    setEditando(e)
    setAbierto(true)
  }

  return (
    <>
      <PageHeader
        title="Ejercicios"
        description="Tu biblioteca para armar rutinas."
        actions={
          <Button variant="accent" onClick={() => abrir(null)}>
            <Plus className="size-4" /> Nuevo ejercicio
          </Button>
        }
      />

      <div
        className="mb-3 flex flex-wrap gap-1.5"
        role="group"
        aria-label="Filtrar por grupo muscular"
      >
        {([['', 'Todos'], ...Object.entries(GRUPOS)] as Array<[GrupoMuscular | '', string]>).map(
          ([k, v]) => (
            <button
              key={k}
              type="button"
              aria-pressed={grupo === k}
              onClick={() => setGrupo(k)}
              className={cn(
                'min-h-9 rounded-full border px-3.5 text-sm font-semibold transition-colors',
                grupo === k
                  ? 'border-foreground bg-foreground text-background'
                  : 'bg-surface hover:bg-muted',
              )}
            >
              {v}
            </button>
          ),
        )}
      </div>
      <div className="relative mb-4 max-w-sm">
        <Search
          className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          aria-label="Buscar ejercicio"
          placeholder="Buscar ejercicio"
          className="pl-9"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <DataState
        query={query}
        empty={
          <EmptyState
            title={grupo || q ? 'Sin resultados' : 'Tu biblioteca está vacía'}
            description={
              grupo || q
                ? 'Prueba con otro grupo muscular o término.'
                : 'Crea ejercicios para usarlos en tus rutinas.'
            }
            action={
              !grupo && !q ? (
                <Button variant="accent" onClick={() => abrir(null)}>
                  Crear ejercicio
                </Button>
              ) : undefined
            }
          />
        }
      >
        {(lista) => (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {lista.map((e) => (
              <li key={e.id} className="flex items-center gap-2 rounded-lg border bg-surface p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{e.nombre}</p>
                  {e.descripcion && (
                    <p className="line-clamp-2 text-xs text-muted-foreground">{e.descripcion}</p>
                  )}
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Badge>{GRUPOS[e.grupoMuscular]}</Badge>
                    <Badge className="bg-transparent text-muted-foreground ring-1 ring-border">
                      {EQUIPOS[e.equipo]}
                    </Badge>
                  </div>
                </div>
                {e.videoUrl && (
                  <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    aria-label={`Ver video de ${e.nombre}`}
                  >
                    <a href={e.videoUrl} target="_blank" rel="noreferrer">
                      <ExternalLink className="size-4" />
                    </a>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Editar ${e.nombre}`}
                  onClick={() => abrir(e)}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Eliminar ${e.nombre}`}
                  onClick={() => setABorrar(e)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DataState>

      <EjercicioDialog open={abierto} onOpenChange={setAbierto} ejercicio={editando} />
      <ConfirmDialog
        open={!!aBorrar}
        onOpenChange={(o) => !o && setABorrar(null)}
        title={`¿Eliminar ${aBorrar?.nombre}?`}
        description="Se quitará de tu biblioteca. Si forma parte de una rutina, no se podrá eliminar."
        confirmLabel="Eliminar"
        destructive
        loading={eliminar.isPending}
        onConfirm={() =>
          aBorrar &&
          eliminar.mutate(aBorrar.id, {
            onSuccess: () => {
              toast.success('Ejercicio eliminado')
              setABorrar(null)
            },
            onError: (e) => {
              toast.error(errorMessage(e))
              setABorrar(null)
            },
          })
        }
      />
    </>
  )
}
