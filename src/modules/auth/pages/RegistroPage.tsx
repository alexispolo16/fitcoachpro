import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/shared/api/client'
import { FormField } from '@/shared/components/FormField'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { AuthShell } from '../components/AuthShell'
import { usePlanes } from '@/modules/admin/hooks'
import { formatUSD } from '@/shared/utils/format'
import { useRegistro } from '../hooks'
import { registroSchema, type RegistroValues } from '../schemas'

export default function RegistroPage() {
  const registro = useRegistro()
  const planes = usePlanes()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegistroValues>({
    resolver: zodResolver(registroSchema),
    defaultValues: { planId: 'plan-basico' },
  })

  return (
    <AuthShell
      title="Crea tu cuenta"
      subtitle="Elige tu plan, paga por transferencia y activamos tu cuenta al verificar el pago."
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
        onSubmit={handleSubmit(({ nombre, email, telefono, especialidad, password, planId }) =>
          registro.mutate({ nombre, email, telefono, especialidad, password, planId }),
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
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Celular" error={errors.telefono?.message}>
            <Input
              type="tel"
              inputMode="tel"
              mask="telefono"
              maxLength={13}
              autoComplete="tel"
              placeholder="0991234567"
              {...register('telefono')}
            />
          </FormField>
          <FormField label="Especialidad" error={errors.especialidad?.message}>
            <Input
              mask="texto"
              maxLength={60}
              placeholder="Ej. Hipertrofia"
              {...register('especialidad')}
            />
          </FormField>
        </div>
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
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Plan</legend>
          {planes.data?.map((p) => (
            <label
              key={p.id}
              className="flex cursor-pointer items-center gap-3 rounded-lg border bg-surface p-3 has-[:checked]:border-accent has-[:checked]:ring-2 has-[:checked]:ring-accent/40"
            >
              <input type="radio" value={p.id} className="accent-accent" {...register('planId')} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{p.nombre}</span>
                <span className="block text-xs text-muted-foreground">
                  Hasta {p.limiteAlumnos} alumnos
                </span>
              </span>
              <span className="num text-xl">{formatUSD(p.precioMensual)}</span>
              <span className="text-xs text-muted-foreground">/mes</span>
            </label>
          ))}
          {errors.planId && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.planId.message}
            </p>
          )}
        </fieldset>
        {registro.isError && (
          <p
            role="alert"
            className="rounded-md bg-destructive/10 p-3 text-sm font-medium text-destructive"
          >
            {errorMessage(registro.error)}
          </p>
        )}
        <Button type="submit" variant="accent" className="w-full" disabled={registro.isPending}>
          {registro.isPending ? 'Creando cuenta…' : 'Crear cuenta y continuar al pago'}
        </Button>
      </form>
    </AuthShell>
  )
}
