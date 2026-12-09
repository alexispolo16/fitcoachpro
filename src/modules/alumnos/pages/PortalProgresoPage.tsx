import { useAuth } from '@/modules/auth/AuthContext'
import { RetosPanel } from '@/modules/retos/components/RetosPanel'
import { MedicionesPanel } from '@/modules/seguimiento/components/MedicionesPanel'
import { ProgresoPanel } from '@/modules/seguimiento/components/ProgresoPanel'
import { useSearchParams } from 'react-router-dom'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'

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
          <TabsTrigger value="medidas">Medidas</TabsTrigger>
          <TabsTrigger value="retos">Retos</TabsTrigger>
        </TabsList>
        <TabsContent value="grafica">
          <ProgresoPanel alumnoId={id} />
        </TabsContent>
        <TabsContent value="medidas">
          <MedicionesPanel alumnoId={id} editable={false} />
        </TabsContent>
        <TabsContent value="retos">
          <RetosPanel alumnoId={id} editable />
        </TabsContent>
      </Tabs>
    </>
  )
}
