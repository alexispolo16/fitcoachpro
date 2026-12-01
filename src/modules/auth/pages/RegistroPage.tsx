import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/shared/api/client'
import { FormField } from '@/shared/components/FormField'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { AuthShell } from '../components/AuthShell'
import { useRegistro } from '../hooks'
import { registroSchema, type RegistroValues } from '../schemas'

export default function RegistroPage() {
  const registro = useRegistro()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegistroValues>({ resolver: zodResolver(registroSchema) })

  return (
    <AuthShell
      title="Crea tu cuenta"
      subtitle="Empieza con el plan Básico: hasta 8 alumnos activos."
      footer={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-semibold text-foreground underline">
            Entrar
          </Link>
        </>
      }
    >
      <form
        onSubmit={handleSubmit(({ nombre, email, password }) =>
          registro.mutate({ nombre, email, password }),
        )}
        className="space-y-4"
        noValidate
      >
        <FormField label="Nombre completo" error={errors.nombre?.message}>
          <Input mask="nombre" maxLength={80} autoComplete="name" {...register('nombre')} />
        </FormField>
        <FormField label="Correo" error={errors.email?.message}>
          <Input
            type="email"
            mask="email"
            maxLength={120}
            autoComplete="email"
            {...register('email')}
          />
        </FormField>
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
        {registro.isError && (
          <p
            role="alert"
            className="rounded-md bg-destructive/10 p-3 text-sm font-medium text-destructive"
          >
            {errorMessage(registro.error)}
          </p>
        )}
        <Button type="submit" variant="accent" className="w-full" disabled={registro.isPending}>
          {registro.isPending ? 'Creando cuenta…' : 'Crear cuenta'}
        </Button>
      </form>
    </AuthShell>
  )
}
