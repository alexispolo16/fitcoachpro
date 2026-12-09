import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useParams } from 'react-router-dom'
import { errorMessage } from '@/shared/api/client'
import { ErrorState } from '@/shared/components/DataState'
import { FormField } from '@/shared/components/FormField'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { AuthShell } from '../components/AuthShell'
import { useAceptarInvitacion, useInvitacion } from '../hooks'
import { invitacionSchema, type InvitacionValues } from '../schemas'

export default function InvitacionPage() {
  const { token = '' } = useParams()
  const info = useInvitacion(token)
  const aceptar = useAceptarInvitacion(token)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<InvitacionValues>({ resolver: zodResolver(invitacionSchema) })

  return (
    <AuthShell
      title="Bienvenido"
      subtitle={
        info.data
          ? `${info.data.entrenadorNombre} te invitó a entrenar con FitCoach Pro.`
          : undefined
      }
      footer={
        <Link to="/login" className="font-semibold text-foreground underline">
          Ya tengo cuenta
        </Link>
      }
    >
      {info.isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : info.isError ? (
        <div className="space-y-3">
          <ErrorState error={info.error} />
          <p className="text-center text-sm text-muted-foreground">
            Pide a tu entrenador que genere un enlace nuevo desde tu ficha.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit((v) => aceptar.mutate(v.password))}
          className="space-y-4"
          noValidate
        >
          <p className="rounded-md bg-muted p-3 text-sm">
            Hola <strong>{info.data?.alumnoNombre}</strong>. Crea una contraseña para{' '}
            <strong>{info.data?.email}</strong>.
          </p>
          <FormField
            label="Contraseña"
            error={errors.password?.message}
            hint="Mínimo 8 caracteres, con letras y números."
          >
            <Input
              type="password"
              maxLength={64}
              autoComplete="new-password"
              {...register('password')}
            />
          </FormField>
          <FormField label="Repite la contraseña" error={errors.confirmar?.message}>
            <Input
              type="password"
              maxLength={64}
              autoComplete="new-password"
              {...register('confirmar')}
            />
          </FormField>
          <div className="space-y-1">
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-accent"
                {...register('consentimiento')}
              />
              <span>
                Autorizo el tratamiento de mis datos personales y de salud (peso, medidas, dieta y
                asistencia) por parte de mi entrenador, conforme a la Ley Orgánica de Protección de
                Datos Personales del Ecuador.
              </span>
            </label>
            {errors.consentimiento && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {errors.consentimiento.message}
              </p>
            )}
          </div>
          {aceptar.isError && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {errorMessage(aceptar.error)}
            </p>
          )}
          <Button type="submit" variant="accent" className="w-full" disabled={aceptar.isPending}>
            {aceptar.isPending ? 'Activando…' : 'Activar mi cuenta'}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
