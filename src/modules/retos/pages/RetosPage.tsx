import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { useAlumnos } from '@/modules/alumnos/hooks'
import { errorMessage } from '@/shared/api/client'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { FormField } from '@/shared/components/FormField'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'
import { Input, Select } from '@/shared/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { addDays, hoyISO } from '@/shared/utils/format'
import { InsigniaGrid } from '../components/InsigniaGrid'
import { ProgresoRetoDialog } from '../components/ProgresoRetoDialog'
import { RetoCard } from '../components/RetoCard'
import { ResumenRetosStats, RetosCumplidos, RetosPorAlumno } from '../components/ResumenRetos'
import { useCrearReto, useEliminarReto, useRetos } from '../hooks'
import { retoSchema, type RetoFormValues } from '../schemas'
import { METRICAS, type Reto, type RetoInput } from '../types'
import { estadoReto } from '../utils'

function NuevoRetoDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const alumnos = useAlumnos({ estado: 'activo' })
  const crear = useCrearReto()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RetoFormValues>({
    resolver: zodResolver(retoSchema),
    defaultValues: { alumnoId: '', titulo: '', metrica: 'kg', fechaLimite: addDays(hoyISO(), 30) },
  })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nuevo reto</DialogTitle>
        </DialogHeader>
        <form
          noValidate
          className="space-y-4"
          onSubmit={handleSubmit((v) =>
            crear.mutate(v as unknown as RetoInput, {
              onSuccess: () => {
                toast.success('Reto creado')
                reset()
                onOpenChange(false)
              },
              onError: (e) => toast.error(errorMessage(e)),
            }),
          )}
        >
          <FormField label="Alumno" error={errors.alumnoId?.message}>
            <Select defaultValue="" {...register('alumnoId')}>
              <option value="" disabled>
                Elige un alumno
              </option>
              {alumnos.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            label="Reto"
            error={errors.titulo?.message}
            hint="Ej.: Prensa de piernas 150 kg, Correr 5 km"
          >
            <Input mask="texto" maxLength={80} {...register('titulo')} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Meta" error={errors.valorMeta?.message}>
              <Input type="number" step="0.1" inputMode="decimal" {...register('valorMeta')} />
            </FormField>
            <FormField label="Unidad" error={errors.metrica?.message}>
              <Select {...register('metrica')}>
                {Object.entries(METRICAS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          <FormField label="Fecha límite" error={errors.fechaLimite?.message}>
            <Input type="date" min={hoyISO()} {...register('fechaLimite')} />
          </FormField>
          <Button type="submit" variant="accent" className="w-full" disabled={crear.isPending}>
            {crear.isPending ? 'Creando…' : 'Crear reto'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function RetosPage() {
  const retos = useRetos()
  const alumnos = useAlumnos()
  const eliminar = useEliminarReto()
  const [nuevo, setNuevo] = useState(false)
  const [filtro, setFiltro] = useState<'todos' | 'en_curso' | 'cumplido' | 'vencido'>('todos')
  const [aActualizar, setAActualizar] = useState<Reto | null>(null)
  const [aBorrar, setABorrar] = useState<Reto | null>(null)
  const nombres = useMemo(() => new Map(alumnos.data?.map((a) => [a.id, a.nombre])), [alumnos.data])

  return (
    <>
      <PageHeader
        title="Retos"
        description="Metas medibles y las insignias que ganan tus alumnos."
        actions={
          <Button variant="accent" onClick={() => setNuevo(true)}>
            <Plus className="size-4" /> Nuevo reto
          </Button>
        }
      />
      <div className="mb-5">
        <ResumenRetosStats />
      </div>
      <Tabs defaultValue="retos">
        <TabsList aria-label="Retos e insignias">
          <TabsTrigger value="retos">Retos</TabsTrigger>
          <TabsTrigger value="cumplidos">Cumplidos</TabsTrigger>
          <TabsTrigger value="alumnos">Por alumno</TabsTrigger>
          <TabsTrigger value="insignias">Insignias</TabsTrigger>
        </TabsList>
        <TabsContent value="retos">
          <div className="mb-3 max-w-48">
            <Select
              aria-label="Filtrar por estado"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value as typeof filtro)}
            >
              <option value="todos">Todos</option>
              <option value="en_curso">En curso</option>
              <option value="cumplido">Cumplidos</option>
              <option value="vencido">Vencidos</option>
            </Select>
          </div>
          <DataState
            query={retos}
            empty={
              <EmptyState
                title="Aún no hay retos"
                description="Crea un reto, por ejemplo «Prensa de piernas 150 kg»."
                action={
                  <Button variant="accent" onClick={() => setNuevo(true)}>
                    Crear reto
                  </Button>
                }
              />
            }
          >
            {(lista) => {
              const visibles = lista.filter((r) => filtro === 'todos' || estadoReto(r) === filtro)
              return visibles.length === 0 ? (
                <EmptyState title="Sin resultados" description="Ningún reto tiene ese estado." />
              ) : (
                <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {visibles.map((r) => (
                    <RetoCard
                      key={r.id}
                      reto={r}
                      alumnoNombre={nombres.get(r.alumnoId)}
                      onProgreso={setAActualizar}
                      onEliminar={setABorrar}
                    />
                  ))}
                </ul>
              )
            }}
          </DataState>
        </TabsContent>
        <TabsContent value="cumplidos">
          <RetosCumplidos nombres={nombres} />
        </TabsContent>
        <TabsContent value="alumnos">
          <RetosPorAlumno nombres={nombres} />
        </TabsContent>
        <TabsContent value="insignias">
          <InsigniaGrid nombres={nombres} />
        </TabsContent>
      </Tabs>

      <NuevoRetoDialog open={nuevo} onOpenChange={setNuevo} />
      <ProgresoRetoDialog reto={aActualizar} onClose={() => setAActualizar(null)} />
      <ConfirmDialog
        open={!!aBorrar}
        onOpenChange={(o) => !o && setABorrar(null)}
        title="¿Eliminar este reto?"
        description="Las insignias ya otorgadas se conservan."
        confirmLabel="Eliminar"
        destructive
        loading={eliminar.isPending}
        onConfirm={() =>
          aBorrar &&
          eliminar.mutate(aBorrar.id, {
            onSuccess: () => {
              toast.success('Reto eliminado')
              setABorrar(null)
            },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  )
}
