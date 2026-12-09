import { Suspense } from 'react'
import { createBrowserRouter, Navigate, useParams } from 'react-router-dom'
import { RequireRole } from '@/modules/auth/components/RequireRole'
import { ListSkeleton } from '@/shared/components/DataState'
import { lazyConReintento } from '@/shared/utils/lazy'
import { AdminLayout } from './layout/AdminLayout'
import { StudentLayout } from './layout/StudentLayout'
import { TrainerLayout } from './layout/TrainerLayout'

const page = (loader: () => Promise<{ default: React.ComponentType }>) => {
  const C = lazyConReintento(loader)
  return (
    <Suspense
      fallback={
        <div className="p-4">
          <ListSkeleton rows={4} />
        </div>
      }
    >
      <C />
    </Suspense>
  )
}

/** Atajos /app/alumnos/:id/<sección> → pestaña de la ficha del alumno. */
function RedirectTab({ tab }: { tab: string }) {
  const { id } = useParams()
  return <Navigate to={`/app/alumnos/${id}?tab=${tab}`} replace />
}

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/login" replace /> },
  { path: '/login', element: page(() => import('@/modules/auth/pages/LoginPage')) },
  { path: '/registro', element: page(() => import('@/modules/auth/pages/RegistroPage')) },
  {
    path: '/recuperar-contrasena',
    element: page(() => import('@/modules/auth/pages/RecuperarPage')),
  },
  {
    path: '/invitacion/:token',
    element: page(() => import('@/modules/auth/pages/InvitacionPage')),
  },
  {
    path: '/pago',
    element: <RequireRole role="ENTRENADOR" allowInactive />,
    children: [{ index: true, element: page(() => import('@/modules/auth/pages/PagoPage')) }],
  },
  {
    path: '/app',
    element: <RequireRole role="ENTRENADOR" />,
    children: [
      {
        element: <TrainerLayout />,
        children: [
          { index: true, element: page(() => import('@/modules/reportes/pages/DashboardPage')) },
          { path: 'alumnos', element: page(() => import('@/modules/alumnos/pages/AlumnosPage')) },
          {
            path: 'alumnos/nuevo',
            element: page(() => import('@/modules/alumnos/pages/AlumnoFormPage')),
          },
          {
            path: 'alumnos/:id',
            element: page(() => import('@/modules/alumnos/pages/AlumnoDetallePage')),
          },
          {
            path: 'alumnos/:id/editar',
            element: page(() => import('@/modules/alumnos/pages/AlumnoFormPage')),
          },
          { path: 'alumnos/:id/medidas', element: <RedirectTab tab="medidas" /> },
          { path: 'alumnos/:id/progreso', element: <RedirectTab tab="progreso" /> },
          { path: 'alumnos/:id/dieta', element: <RedirectTab tab="dieta" /> },
          {
            path: 'alumnos/:id/dieta/nueva',
            element: page(() => import('@/modules/dietas/pages/DietaEditorPage')),
          },
          { path: 'rutinas', element: page(() => import('@/modules/rutinas/pages/RutinasPage')) },
          {
            path: 'rutinas/nueva',
            element: page(() => import('@/modules/rutinas/pages/RutinaBuilderPage')),
          },
          {
            path: 'rutinas/:id',
            element: page(() => import('@/modules/rutinas/pages/RutinaBuilderPage')),
          },
          { path: 'agenda', element: page(() => import('@/modules/agenda/pages/AgendaPage')) },
          { path: 'retos', element: page(() => import('@/modules/retos/pages/RetosPage')) },
          { path: 'reportes', element: page(() => import('@/modules/reportes/pages/ReportePage')) },
          {
            path: 'ejercicios',
            element: page(() => import('@/modules/rutinas/pages/EjerciciosPage')),
          },
          { path: 'sedes', element: page(() => import('@/modules/agenda/pages/SedesPage')) },
          {
            path: 'actividad',
            element: page(() => import('@/modules/auditoria/pages/ActividadPage')),
          },
        ],
      },
    ],
  },
  {
    path: '/alumno',
    element: <RequireRole role="ALUMNO" />,
    children: [
      {
        element: <StudentLayout />,
        children: [
          { index: true, element: page(() => import('@/modules/alumnos/pages/PortalInicioPage')) },
          {
            path: 'entrenamiento',
            element: page(() => import('@/modules/alumnos/pages/PortalHoyPage')),
          },
          { path: 'dieta', element: page(() => import('@/modules/alumnos/pages/PortalDietaPage')) },
          {
            path: 'progreso',
            element: page(() => import('@/modules/alumnos/pages/PortalProgresoPage')),
          },
          {
            path: 'cardio',
            element: page(() => import('@/modules/alumnos/pages/PortalCardioPage')),
          },
        ],
      },
    ],
  },
  {
    path: '/admin',
    element: <RequireRole role="ADMIN" />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to="/admin/planes" replace /> },
          { path: 'planes', element: page(() => import('@/modules/admin/pages/PlanesPage')) },
          {
            path: 'entrenadores',
            element: page(() => import('@/modules/admin/pages/EntrenadoresPage')),
          },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/login" replace /> },
])
