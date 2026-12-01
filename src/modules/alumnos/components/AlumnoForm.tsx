import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { FormField } from '@/shared/components/FormField'
import { Button } from '@/shared/components/ui/button'
import { Input, Select, Textarea } from '@/shared/components/ui/input'
import { hoyISO } from '@/shared/utils/format'
import { alumnosApi } from '../api'
import { alumnoSchema, type AlumnoFormValues } from '../schemas'
import { OBJETIVOS, SEXOS, type Alumno, type AlumnoInput } from '../types'

interface Props {
  alumno?: Alumno
  saving?: boolean
  serverEmailError?: string
  onSubmit: (data: AlumnoInput) => void
  onCancel: () => void
}

export function AlumnoForm({ alumno, saving, serverEmailError, onSubmit, onCancel }: Props) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<AlumnoFormValues>({
    resolver: zodResolver(alumnoSchema),
    defaultValues: {
      nombre: alumno?.nombre ?? '',
      email: alumno?.email ?? '',
      telefono: alumno?.telefono ?? '',
      fechaNacimiento: alumno?.fechaNacimiento ?? '',
      sexo: alumno?.sexo,
      objetivo: alumno?.objetivo,
      condicionInicial: alumno?.condicionInicial ?? '',
      pesoObjetivo: alumno?.pesoObjetivo,
    },
  })

  // Correo único: se verifica al salir del campo, antes de enviar el formulario.
  const emailReg = register('email', {
    onBlur: async (e) => {
      const email = e.target.value.trim()
      if (!/^\S+@\S+\.\S+$/.test(email)) return
      const { disponible } = await alumnosApi.emailDisponible(email, alumno?.id)
      if (!disponible) setError('email', { message: 'Ya hay un alumno o usuario con este correo.' })
    },
  })

  return (
    <form
      onSubmit={handleSubmit((v) => onSubmit(v as unknown as AlumnoInput))}
      className="space-y-4"
      noValidate
    >
      <FormField label="Nombre completo" error={errors.nombre?.message}>
        <Input mask="nombre" maxLength={80} autoComplete="off" {...register('nombre')} />
      </FormField>
      <FormField label="Correo" error={errors.email?.message ?? serverEmailError}>
        <Input type="email" mask="email" maxLength={120} autoComplete="off" {...emailReg} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Celular" error={errors.telefono?.message} hint="Opcional">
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
        <FormField
          label="Fecha de nacimiento"
          error={errors.fechaNacimiento?.message}
          hint="Opcional"
        >
          <Input type="date" min="1900-01-01" max={hoyISO()} {...register('fechaNacimiento')} />
        </FormField>
      </div>
      <FormField
        label="Sexo"
        error={errors.sexo?.message}
        hint="Define qué modelo 3D se muestra: masculino o femenino."
      >
        <Select {...register('sexo')} defaultValue={alumno?.sexo ?? ''}>
          <option value="" disabled>
            Elige el sexo
          </option>
          {Object.entries(SEXOS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Objetivo" error={errors.objetivo?.message}>
          <Select {...register('objetivo')} defaultValue={alumno?.objetivo ?? ''}>
            <option value="" disabled>
              Elige un objetivo
            </option>
            {Object.entries(OBJETIVOS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Peso objetivo (kg)" error={errors.pesoObjetivo?.message} hint="Opcional">
          <Input type="number" step="0.1" inputMode="decimal" {...register('pesoObjetivo')} />
        </FormField>
      </div>
      <FormField
        label="Condición inicial"
        error={errors.condicionInicial?.message}
        hint="Lesiones, experiencia, restricciones médicas."
      >
        <Textarea maxLength={400} {...register('condicionInicial')} />
      </FormField>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="accent" disabled={saving}>
          {saving ? 'Guardando…' : alumno ? 'Guardar cambios' : 'Crear alumno'}
        </Button>
      </div>
    </form>
  )
}
