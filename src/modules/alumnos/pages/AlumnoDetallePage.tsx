import { ArrowLeft, Mail, Pencil } from 'lucide-react'
import { Suspense, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { DataState } from '@/shared/components/DataState'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { formatFecha, formatNum } from '@/shared/utils/format'
import { MedicionesPanel } from '@/modules/seguimiento/components/MedicionesPanel'
import { HorariosAlumnoPanel } from '@/modules/agenda/components/HorariosAlumnoPanel'
import { SedeHorarioResumen } from '@/modules/agenda/components/SedeHorarioResumen'
import { CardioPanel } from '@/modules/cardio/components/CardioPanel'
import { DietaPanel } from '@/modules/dietas/components/DietaPanel'
import { RutinaAlumnoPanel } from '@/modules/rutinas/components/RutinaAlumnoPanel'
import { RetosPanel } from '@/modules/retos/components/RetosPanel'
import { ModeloCorporalPanel } from '@/modules/seguimiento/components/ModeloCorporalPanel'
import { ProgresoPanel } from '@/modules/seguimiento/components/ProgresoPanel'
import { ListSkeleton } from '@/shared/components/DataState'
import { Avatar } from '../components/Avatar'

import { lazyConReintento } from '@/shared/utils/lazy'

const AvatarMedidas = lazyConReintento(() => import('@/modules/avatar/ui/AvatarMedidas'))
import { InvitarDialog } from '../components/InvitarDialog'
import { useAlumno } from '../hooks'
import { OBJETIVOS, type Alumno } from '../types'

// Poner en true para volver a mostrar las pestañas del cuerpo 3D.
const MODELO_3D_DISPONIBLE = false

const Dato = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
    <dd className="mt-0.5 text-sm">{children || '—'}</dd>
  </div>
)

function Resumen({ a }: { a: Alumno }) {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1.3fr_1fr]">
      <dl className="grid gap-4 rounded-lg border bg-surface p-4 sm:grid-cols-2">
        <Dato label="Correo">{a.email}</Dato>
        <Dato label="Celular">{a.telefono}</Dato>
        <Dato label="Fecha de nacimiento">
          {a.fechaNacimiento ? formatFecha(a.fechaNacimiento) : ''}
        </Dato>
        <Dato label="Alta">{formatFecha(a.creadoEn)}</Dato>
        <Dato label="Objetivo">{OBJETIVOS[a.objetivo]}</Dato>
        <Dato label="Peso objetivo">{a.pesoObjetivo ? `${formatNum(a.pesoObjetivo)} kg` : ''}</Dato>
        <div className="sm:col-span-2">
          <Dato label="Condición inicial">{a.condicionInicial}</Dato>
        </div>
      </dl>
      <SedeHorarioResumen alumnoId={a.id} />
    </div>
  )
}

export default function AlumnoDetallePage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') ?? 'resumen'
  const query = useAlumno(id)
  const [invitar, setInvitar] = useState<Alumno | null>(null)

  return (
    <>
      <Link
        to="/app/alumnos"
        className="mb-4 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Alumnos
      </Link>
      <DataState query={query} empty={null} skeleton={<Skeleton className="h-64 w-full" />}>
        {(a) => (
          <>
            <header className="mb-5 flex flex-wrap items-center gap-4">
              <Avatar nombre={a.nombre} className="size-16 text-3xl" />
              <div className="min-w-[12rem] flex-1">
                <h1 className="break-words font-display text-3xl font-bold uppercase leading-none sm:text-4xl">
                  {a.nombre}
                </h1>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge variant={a.activo ? 'success' : 'default'}>
                    {a.activo ? 'Activo' : 'Inactivo'}
                  </Badge>
                  <Badge>{OBJETIVOS[a.objetivo]}</Badge>
                  {!a.invitado && <Badge variant="warning">Sin invitar</Badge>}
                </div>
              </div>
              <div className="flex w-full gap-2 sm:w-auto">
                <Button variant="outline" onClick={() => setInvitar(a)}>
                  <Mail className="size-4" /> Invitar
                </Button>
                <Button asChild variant="outline">
                  <Link to={`/app/alumnos/${a.id}/editar`}>
                    <Pencil className="size-4" /> Editar
                  </Link>
                </Button>
              </div>
            </header>

            <Tabs value={tab} onValueChange={(t) => setParams({ tab: t }, { replace: true })}>
              <TabsList aria-label="Secciones del alumno">
                <TabsTrigger value="resumen">Resumen</TabsTrigger>
                <TabsTrigger value="medidas">Medidas</TabsTrigger>
                <TabsTrigger value="progreso">Progreso</TabsTrigger>
                {MODELO_3D_DISPONIBLE && <TabsTrigger value="medidas3d">Medidas 3D</TabsTrigger>}
                {MODELO_3D_DISPONIBLE && <TabsTrigger value="cuerpo">Modelo corporal</TabsTrigger>}
                <TabsTrigger value="horarios">Horarios</TabsTrigger>
                <TabsTrigger value="rutina">Rutina</TabsTrigger>
                <TabsTrigger value="dieta">Dieta</TabsTrigger>
                <TabsTrigger value="retos">Retos</TabsTrigger>
                <TabsTrigger value="cardio">Cardio</TabsTrigger>
              </TabsList>
              <TabsContent value="resumen">
                <Resumen a={a} />
              </TabsContent>
              <TabsContent value="medidas">
                <MedicionesPanel alumnoId={a.id} />
              </TabsContent>
              <TabsContent value="progreso">
                <ProgresoPanel alumnoId={a.id} />
              </TabsContent>
              {MODELO_3D_DISPONIBLE && (
                <TabsContent value="medidas3d">
                  <Suspense fallback={<ListSkeleton rows={4} />}>
                    <AvatarMedidas alumnoId={a.id} />
                  </Suspense>
                </TabsContent>
              )}
              {MODELO_3D_DISPONIBLE && (
                <TabsContent value="cuerpo">
                  <ModeloCorporalPanel alumnoId={a.id} />
                </TabsContent>
              )}
              <TabsContent value="horarios">
                <HorariosAlumnoPanel alumno={{ id: a.id, nombre: a.nombre }} />
              </TabsContent>
              <TabsContent value="rutina">
                <RutinaAlumnoPanel alumnoId={a.id} />
              </TabsContent>
              <TabsContent value="dieta">
                <DietaPanel alumnoId={a.id} />
              </TabsContent>
              <TabsContent value="retos">
                <RetosPanel alumnoId={a.id} editable />
              </TabsContent>
              <TabsContent value="cardio">
                <CardioPanel alumnoId={a.id} />
              </TabsContent>
            </Tabs>
            <InvitarDialog alumno={invitar} onClose={() => setInvitar(null)} />
          </>
        )}
      </DataState>
    </>
  )
}
