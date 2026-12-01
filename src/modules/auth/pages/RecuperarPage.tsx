import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { errorMessage } from '@/shared/api/client'
import { FormField } from '@/shared/components/FormField'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { AuthShell } from '../components/AuthShell'
import { useRecuperar } from '../hooks'
import { recuperarSchema, type RecuperarValues } from '../schemas'

export default function RecuperarPage() {
  const recuperar = useRecuperar()
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<RecuperarValues>({ resolver: zodResolver(recuperarSchema) })

  return (
    <AuthShell
      title="Recuperar acceso"
      subtitle="Te enviaremos un enlace para crear una contraseña nueva."
      footer={
        <Link to="/login" className="font-semibold text-foreground underline">
          Volver a entrar
        </Link>
      }
    >
      {recuperar.isSuccess ? (
        <div
          role="status"
          className="flex flex-col items-center gap-2 rounded-lg border bg-surface p-6 text-center"
        >
          <MailCheck className="size-8 text-success" aria-hidden />
          <p className="font-semibold">Revisa tu correo</p>
          <p className="text-sm text-muted-foreground">
            Si {getValues('email')} tiene una cuenta, recibirás el enlace en unos minutos.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit((v) => recuperar.mutate(v))} className="space-y-4" noValidate>
          <FormField label="Correo" error={errors.email?.message}>
            <Input
              type="email"
              mask="email"
              maxLength={120}
              autoComplete="email"
              {...register('email')}
            />
          </FormField>
          {recuperar.isError && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {errorMessage(recuperar.error)}
            </p>
          )}
          <Button type="submit" variant="accent" className="w-full" disabled={recuperar.isPending}>
            {recuperar.isPending ? 'Enviando…' : 'Enviar enlace'}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
