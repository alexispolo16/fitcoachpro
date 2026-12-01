import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/shared/api/client'
import { FormField } from '@/shared/components/FormField'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { AuthShell } from '../components/AuthShell'
import { useLogin } from '../hooks'
import { loginSchema, type LoginValues } from '../schemas'

const DEMOS = [
  ['Entrenador', 'entrenador@demo.com'],
  ['Alumno', 'alumno@demo.com'],
  ['Admin', 'admin@demo.com'],
] as const

export default function LoginPage() {
  const login = useLogin()
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  return (
    <AuthShell
      title="Entrar"
      subtitle="Accede a tu panel de FitCoach Pro."
      footer={
        <>
          ¿Eres entrenador y aún no tienes cuenta?{' '}
          <Link to="/registro" className="font-semibold text-foreground underline">
            Crea tu cuenta
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit((v) => login.mutate(v))} className="space-y-4" noValidate>
        <FormField label="Correo" error={errors.email?.message}>
          <Input
            type="email"
            mask="email"
            maxLength={120}
            autoComplete="email"
            {...register('email')}
          />
        </FormField>
        <FormField label="Contraseña" error={errors.password?.message}>
          <Input
            type="password"
            maxLength={64}
            autoComplete="current-password"
            {...register('password')}
          />
        </FormField>
        {login.isError && (
          <p
            role="alert"
            className="rounded-md bg-destructive/10 p-3 text-sm font-medium text-destructive"
          >
            {errorMessage(login.error)}
          </p>
        )}
        <Button type="submit" variant="accent" className="w-full" disabled={login.isPending}>
          {login.isPending ? 'Entrando…' : 'Entrar'}
        </Button>
        <div className="text-center">
          <Link to="/recuperar-contrasena" className="text-sm font-medium underline">
            Olvidé mi contraseña
          </Link>
        </div>
      </form>

      <div className="mt-8 rounded-lg border border-dashed p-3">
        <p className="text-xs font-semibold text-muted-foreground">
          Cuentas de demostración (clave: Demo1234)
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {DEMOS.map(([label, email]) => (
            <Button
              key={email}
              size="sm"
              variant="outline"
              onClick={() => {
                setValue('email', email)
                setValue('password', 'Demo1234')
              }}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
    </AuthShell>
  )
}
