import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { useEffect } from 'react'
import {
  Controller,
  useFieldArray,
  useForm,
  type Control,
  type UseFormRegister,
} from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { DataState } from '@/shared/components/DataState'
import { FormField } from '@/shared/components/FormField'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { Input, Select, Textarea } from '@/shared/components/ui/input'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Switch } from '@/shared/components/ui/switch'
import { DIAS } from '@/shared/utils/format'
import { newId } from '@/shared/utils/id'
import { useEjercicios, useGuardarRutina, useRutina } from '../hooks'
import { rutinaSchema, type RutinaFormValues } from '../schemas'
import { GRUPOS, type Ejercicio, type RutinaInput } from '../types'

const nuevoEjercicio = () => ({
  id: newId(),
  ejercicioId: '',
  series: 3,
  repeticiones: 10,
  cargaKg: 0,
  descansoSeg: 60,
  notas: '',
})
const nuevoDia = (n: number) => ({
  id: newId(),
  nombre: `Día ${n}`,
  diaSemana: Math.min(n, 7),
  ejercicios: [nuevoEjercicio()],
})

type FormErrors = ReturnType<typeof useForm<RutinaFormValues>>['formState']['errors']

function DiaCard({
  index,
  control,
  register,
  errors,
  biblioteca,
  onRemove,
  canRemove,
}: {
  index: number
  control: Control<RutinaFormValues>
  register: UseFormRegister<RutinaFormValues>
  errors: FormErrors
  biblioteca: Ejercicio[]
  onRemove: () => void
  canRemove: boolean
}) {
  const { fields, append, remove } = useFieldArray({ control, name: `dias.${index}.ejercicios` })
  const diaErr = errors.dias?.[index]

  return (
    <section className="rounded-lg border bg-surface" aria-label={`Día ${index + 1}`}>
      <div className="grid gap-3 border-b p-4 sm:grid-cols-[1fr_11rem_auto] sm:items-end">
        <FormField label="Nombre del día" error={diaErr?.nombre?.message}>
          <Input mask="texto" maxLength={40} {...register(`dias.${index}.nombre`)} />
        </FormField>
        <FormField label="Día de la semana">
          <Select {...register(`dias.${index}.diaSemana`)}>
            {DIAS.map((d, i) => (
              <option key={d} value={i + 1}>
                {d}
              </option>
            ))}
          </Select>
        </FormField>
        <Button
          variant="ghost"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={`Quitar día ${index + 1}`}
        >
          <Trash2 className="size-4" /> Quitar día
        </Button>
      </div>

      <ul className="divide-y">
        {fields.map((f, i) => {
          const e = diaErr?.ejercicios?.[i]
          const base = `dias.${index}.ejercicios.${i}` as const
          return (
            <li
              key={f.id}
              className="grid grid-cols-4 gap-2 p-3 sm:grid-cols-[1fr_5rem_5rem_6rem_6rem_auto] sm:items-end"
            >
              <div className="col-span-4 sm:col-span-1">
                <FormField label="Ejercicio" error={e?.ejercicioId?.message}>
                  <Select defaultValue="" {...register(`${base}.ejercicioId`)}>
                    <option value="" disabled>
                      Elige un ejercicio
                    </option>
                    {(Object.keys(GRUPOS) as Array<keyof typeof GRUPOS>).map((g) => {
                      const items = biblioteca.filter((x) => x.grupoMuscular === g)
                      return items.length ? (
                        <optgroup key={g} label={GRUPOS[g]}>
                          {items.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.nombre}
                            </option>
                          ))}
                        </optgroup>
                      ) : null
                    })}
                  </Select>
                </FormField>
              </div>
              <FormField label="Series" error={e?.series?.message}>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={20}
                  step={1}
                  {...register(`${base}.series`)}
                />
              </FormField>
              <FormField label="Reps" error={e?.repeticiones?.message}>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={200}
                  step={1}
                  {...register(`${base}.repeticiones`)}
                />
              </FormField>
              <FormField label="Kg" error={e?.cargaKg?.message}>
                <Input
                  type="number"
                  step="0.5"
                  inputMode="decimal"
                  {...register(`${base}.cargaKg`)}
                />
              </FormField>
              <FormField label="Desc. (s)" error={e?.descansoSeg?.message}>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={600}
                  step={1}
                  {...register(`${base}.descansoSeg`)}
                />
              </FormField>
              <div className="col-span-4 sm:col-span-full">
                <FormField label="Notas" error={e?.notas?.message}>
                  <Input
                    mask="texto"
                    maxLength={120}
                    placeholder="Opcional. Ej. tempo lento, pausa abajo"
                    {...register(`${base}.notas`)}
                  />
                </FormField>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Quitar ejercicio ${i + 1} del día ${index + 1}`}
                onClick={() => remove(i)}
                className="justify-self-end"
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          )
        })}
      </ul>
      {typeof diaErr?.ejercicios?.message === 'string' && (
        <p role="alert" className="px-4 pb-2 text-xs font-medium text-destructive">
          {diaErr.ejercicios.message}
        </p>
      )}
      {diaErr?.ejercicios?.root?.message && (
        <p role="alert" className="px-4 pb-2 text-xs font-medium text-destructive">
          {diaErr.ejercicios.root.message}
        </p>
      )}
      <div className="border-t p-3">
        <Button variant="outline" size="sm" onClick={() => append(nuevoEjercicio())}>
          <Plus className="size-4" /> Añadir ejercicio
        </Button>
      </div>
    </section>
  )
}

function Builder({ inicial, id }: { inicial?: RutinaFormValues; id?: string }) {
  const navigate = useNavigate()
  const guardar = useGuardarRutina(id)
  const biblioteca = useEjercicios()
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RutinaFormValues>({
    resolver: zodResolver(rutinaSchema),
    defaultValues: inicial ?? {
      nombre: '',
      descripcion: '',
      esPlantilla: true,
      dias: [nuevoDia(1)],
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'dias' })

  useEffect(() => {
    if (biblioteca.isSuccess && biblioteca.data.length === 0)
      toast.info('Primero crea ejercicios en tu biblioteca.')
  }, [biblioteca.isSuccess, biblioteca.data])

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit((v) =>
        guardar.mutate(v as unknown as RutinaInput, {
          onSuccess: () => {
            toast.success(id ? 'Rutina actualizada' : 'Rutina creada')
            navigate('/app/rutinas')
          },
          onError: (e) => toast.error(errorMessage(e)),
        }),
      )}
    >
      <div className="grid gap-4 rounded-lg border bg-surface p-4 md:grid-cols-2">
        <FormField label="Nombre de la rutina" error={errors.nombre?.message}>
          <Input mask="texto" maxLength={80} {...register('nombre')} />
        </FormField>
        <div className="flex items-end">
          <Controller
            control={control}
            name="esPlantilla"
            render={({ field }) => (
              <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm font-medium">
                <Switch checked={field.value} onCheckedChange={field.onChange} />
                Guardar como plantilla reutilizable
              </label>
            )}
          />
        </div>
        <div className="md:col-span-2">
          <FormField label="Descripción" error={errors.descripcion?.message} hint="Opcional">
            <Textarea maxLength={300} {...register('descripcion')} />
          </FormField>
        </div>
      </div>

      {fields.map((f, i) => (
        <DiaCard
          key={f.id}
          index={i}
          control={control}
          register={register}
          errors={errors}
          biblioteca={biblioteca.data ?? []}
          onRemove={() => remove(i)}
          canRemove={fields.length > 1}
        />
      ))}
      {errors.dias?.message && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {errors.dias.message}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" onClick={() => append(nuevoDia(fields.length + 1))}>
          <Plus className="size-4" /> Añadir día
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate('/app/rutinas')}>
            Cancelar
          </Button>
          <Button type="submit" variant="accent" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : 'Guardar rutina'}
          </Button>
        </div>
      </div>
    </form>
  )
}

export default function RutinaBuilderPage() {
  const { id } = useParams()
  const query = useRutina(id)
  return (
    <>
      <PageHeader
        title={id ? 'Editar rutina' : 'Nueva rutina'}
        description="Define los días y, por cada ejercicio, series, repeticiones, carga y descanso."
      />
      {id ? (
        <DataState query={query} empty={null} skeleton={<Skeleton className="h-96" />}>
          {(r) => (
            <Builder
              id={r.id}
              inicial={{
                nombre: r.nombre,
                descripcion: r.descripcion ?? '',
                esPlantilla: r.esPlantilla,
                dias: r.dias,
              }}
            />
          )}
        </DataState>
      ) : (
        <Builder />
      )}
    </>
  )
}
