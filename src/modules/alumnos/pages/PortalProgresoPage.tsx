import { useAuth } from '@/modules/auth/AuthContext'
import { RetosPanel } from '@/modules/retos/components/RetosPanel'
import { MedicionesPanel } from '@/modules/seguimiento/components/MedicionesPanel'
import { ModeloCorporalPanel } from '@/modules/seguimiento/components/ModeloCorporalPanel'
import { ProgresoPanel } from '@/modules/seguimiento/components/ProgresoPanel'
import { Suspense } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ListSkeleton } from '@/shared/components/DataState'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'

import { lazyConReintento } from '@/shared/utils/lazy'

// Poner en true para volver a mostrar las pestañas del cuerpo 3D.
const MODELO_3D_DISPONIBLE = false

const AvatarMedidas = lazyConReintento(() => import('@/modules/avatar/ui/AvatarMedidas'))

export default function PortalProgresoPage() {
  const { user } = useAuth()
  const id = user?.alumnoId
  const [params, setParams] = useSearchParams()
  if (!id) return null
  return (
    <>
      <h1 className="mb-4 font-display text-4xl font-bold uppercase leading-none">Mi progreso</h1>
      <Tabs
        value={params.get('tab') ?? 'grafica'}
        onValueChange={(t) => setParams({ tab: t }, { replace: true })}
      >
        <TabsList aria-label="Secciones de progreso">
          <TabsTrigger value="grafica">Gráficas</TabsTrigger>
          {MODELO_3D_DISPONIBLE && <TabsTrigger value="medidas3d">Medidas 3D</TabsTrigger>}
          {MODELO_3D_DISPONIBLE && <TabsTrigger value="cuerpo">Mi cuerpo</TabsTrigger>}
          <TabsTrigger value="medidas">Medidas</TabsTrigger>
          <TabsTrigger value="retos">Retos</TabsTrigger>
        </TabsList>
        <TabsContent value="grafica">
          <ProgresoPanel alumnoId={id} />
        </TabsContent>
        {MODELO_3D_DISPONIBLE && (
          <TabsContent value="medidas3d">
            <Suspense fallback={<ListSkeleton rows={4} />}>
              <AvatarMedidas alumnoId={id} editable={false} />
            </Suspense>
          </TabsContent>
        )}
        {MODELO_3D_DISPONIBLE && (
          <TabsContent value="cuerpo">
            <ModeloCorporalPanel alumnoId={id} />
          </TabsContent>
        )}
        <TabsContent value="medidas">
          <MedicionesPanel alumnoId={id} editable={false} />
        </TabsContent>
        <TabsContent value="retos">
          <RetosPanel alumnoId={id} />
        </TabsContent>
      </Tabs>
    </>
  )
}
