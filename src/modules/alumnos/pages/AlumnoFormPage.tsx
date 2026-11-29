import { isAxiosError } from 'axios'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { DataState } from '@/shared/components/DataState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { SedeHorarioResumen } from '@/modules/agenda/components/SedeHorarioResumen'
import { AlumnoForm } from '../components/AlumnoForm'
import { useAlumno, useGuardarAlumno } from '../hooks'

export default function AlumnoFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const query = useAlumno(id)
  const guardar = useGuardarAlumno(id)

  const serverEmailError =
    guardar.isError && isAxiosError(guardar.error) && guardar.error.response?.status === 409
      ? errorMessage(guardar.error)
      : undefined

  const form = (
    <div
      className={
        id ? 'grid items-start gap-6 lg:grid-cols-[minmax(0,36rem)_minmax(0,24rem)]' : 'max-w-xl'
      }
    >
      <div>
        <AlumnoForm
          alumno={query.data}
          saving={guardar.isPending}
          serverEmailError={serverEmailError}
          onCancel={() => navigate(-1)}
          onSubmit={(data) =>
            guardar.mutate(data, {
              onSuccess: (a) => {
                toast.success(id ? 'Cambios guardados' : 'Alumno creado')
                navigate(`/app/alumnos/${a.id}`)
              },
              onError: (e) => !serverEmailError && toast.error(errorMessage(e)),
            })
          }
        />
      </div>
      {id && <SedeHorarioResumen alumnoId={id} />}
    </div>
  )

  return (
    <>
      <PageHeader title={id ? 'Editar alumno' : 'Nuevo alumno'} />
      {id ? (
        <DataState query={query} empty={null} skeleton={<Skeleton className="h-96 max-w-xl" />}>
          {() => form}
        </DataState>
      ) : (
        form
      )}
    </>
  )
}
