import { Copy, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { DataState } from '@/shared/components/DataState'
import { FormField } from '@/shared/components/FormField'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { Input, Select } from '@/shared/components/ui/input'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { cn } from '@/shared/utils/cn'
import { DIAS, formatMes, mesActual } from '@/shared/utils/format'
import { newId } from '@/shared/utils/id'
import { useAlumno } from '@/modules/alumnos/hooks'
import { useCrearVersionDieta, useDietas } from '../hooks'
import { planSchema } from '../schemas'
import { TIPOS_COMIDA, type Comida, type PlanAlimentacion } from '../types'
import { redondear, totalesDia } from '../utils'

const nueva = (dia: number): Comida => ({
  id: newId(),
  dia,
  tipo: 'Desayuno',
  descripcion: '',
  porciones: 1,
  kcal: 0,
  proteinaG: 0,
  carbosG: 0,
  grasasG: 0,
})

function Editor({
  alumnoId,
  base,
  planes,
}: {
  alumnoId: string
  base?: PlanAlimentacion
  planes: PlanAlimentacion[]
}) {
  const navigate = useNavigate()
  const guardar = useCrearVersionDieta(alumnoId)
  const [mes, setMes] = useState(base?.mes ?? mesActual())
  const [motivo, setMotivo] = useState('')
  const [comidas, setComidas] = useState<Comida[]>(
    base?.comidas.map((c) => ({ ...c, id: newId() })) ?? [],
  )
  const [dia, setDia] = useState(1)
  const [errores, setErrores] = useState<string[]>([])

  const delDia = comidas.filter((c) => c.dia === dia)
  const t = useMemo(() => totalesDia(comidas, dia), [comidas, dia])
  const existeMes = planes.some((p) => p.mes === mes)

  const cambiar = (id: string, patch: Partial<Comida>) =>
    setComidas((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)))
  const num = (v: string) => (v.trim() === '' ? NaN : Number(v.replace(',', '.')))

  const copiarAlResto = () => {
    setComidas((cs) => [
      ...cs.filter((c) => c.dia === dia),
      ...[1, 2, 3, 4, 5, 6, 7]
        .filter((d) => d !== dia)
        .flatMap((d) =>
          cs.filter((c) => c.dia === dia).map((c) => ({ ...c, id: newId(), dia: d })),
        ),
    ])
    toast.success(`${DIAS[dia - 1]} copiado al resto de la semana`)
  }

  const enviar = () => {
    const r = planSchema.safeParse({
      mes,
      motivoCambio: motivo || (existeMes ? '' : 'Plan inicial del mes'),
      comidas,
    })
    if (!r.success) {
      setErrores([...new Set(r.error.issues.map((i) => i.message))])
      return
    }
    setErrores([])
    guardar.mutate(r.data, {
      onSuccess: (p) => {
        toast.success(`Versión ${p.version} guardada`)
        navigate(`/app/alumnos/${alumnoId}?tab=dieta`)
      },
      onError: (e) => toast.error(errorMessage(e)),
    })
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-lg border bg-surface p-4 md:grid-cols-[12rem_1fr]">
        <FormField label="Mes del plan">
          <Input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
        </FormField>
        <FormField
          label={existeMes ? 'Motivo del cambio' : 'Motivo (opcional en el primer plan del mes)'}
          hint={
            existeMes
              ? `Se creará una nueva versión de ${formatMes(mes)}; la anterior queda en el historial.`
              : undefined
          }
        >
          <Input
            mask="texto"
            maxLength={200}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ej.: subimos proteína por el aumento de carga"
          />
        </FormField>
      </div>

      <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Día de la semana">
        {DIAS.map((d, i) => (
          <button
            key={d}
            role="tab"
            type="button"
            aria-selected={dia === i + 1}
            onClick={() => setDia(i + 1)}
            className={cn(
              'min-h-10 shrink-0 rounded-md border px-3.5 text-sm font-semibold',
              dia === i + 1
                ? 'border-foreground bg-foreground text-background'
                : 'bg-surface hover:bg-muted',
            )}
          >
            {d.slice(0, 3)}{' '}
            <span className="num ml-1 text-xs opacity-70">
              {comidas.filter((c) => c.dia === i + 1).length}
            </span>
          </button>
        ))}
      </div>

      <ul className="space-y-2">
        {delDia.map((c) => (
          <li
            key={c.id}
            className="grid grid-cols-4 gap-2 rounded-lg border bg-surface p-3 md:grid-cols-[9rem_1fr_5rem_5rem_4.5rem_4.5rem_4.5rem_auto] md:items-end"
          >
            <div className="col-span-2 md:col-span-1">
              <FormField label="Comida">
                <Select
                  value={c.tipo}
                  onChange={(e) => cambiar(c.id, { tipo: e.target.value as Comida['tipo'] })}
                >
                  {TIPOS_COMIDA.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </FormField>
            </div>
            <div className="col-span-4 md:order-none md:col-span-1">
              <FormField label="Descripción">
                <Input
                  mask="texto"
                  maxLength={200}
                  value={c.descripcion}
                  onChange={(e) => cambiar(c.id, { descripcion: e.target.value })}
                />
              </FormField>
            </div>
            <FormField label="Porc.">
              <Input
                type="number"
                step="0.5"
                inputMode="decimal"
                value={Number.isNaN(c.porciones) ? '' : c.porciones}
                onChange={(e) => cambiar(c.id, { porciones: num(e.target.value) })}
              />
            </FormField>
            <FormField label="Kcal">
              <Input
                type="number"
                inputMode="numeric"
                value={Number.isNaN(c.kcal) ? '' : c.kcal}
                onChange={(e) => cambiar(c.id, { kcal: num(e.target.value) })}
              />
            </FormField>
            <FormField label="P (g)">
              <Input
                type="number"
                inputMode="numeric"
                value={Number.isNaN(c.proteinaG) ? '' : c.proteinaG}
                onChange={(e) => cambiar(c.id, { proteinaG: num(e.target.value) })}
              />
            </FormField>
            <FormField label="C (g)">
              <Input
                type="number"
                inputMode="numeric"
                value={Number.isNaN(c.carbosG) ? '' : c.carbosG}
                onChange={(e) => cambiar(c.id, { carbosG: num(e.target.value) })}
              />
            </FormField>
            <FormField label="G (g)">
              <Input
                type="number"
                inputMode="numeric"
                value={Number.isNaN(c.grasasG) ? '' : c.grasasG}
                onChange={(e) => cambiar(c.id, { grasasG: num(e.target.value) })}
              />
            </FormField>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Quitar comida"
              onClick={() => setComidas((cs) => cs.filter((x) => x.id !== c.id))}
            >
              <Trash2 className="size-4" />
            </Button>
          </li>
        ))}
      </ul>
      {delDia.length === 0 && (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Aún no hay comidas para {DIAS[dia - 1].toLowerCase()}.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setComidas((cs) => [...cs, nueva(dia)])}>
            <Plus className="size-4" /> Añadir comida
          </Button>
          <Button variant="outline" onClick={copiarAlResto} disabled={delDia.length === 0}>
            <Copy className="size-4" /> Copiar al resto de días
          </Button>
        </div>
        <p className="num text-3xl" aria-live="polite">
          {redondear(t.kcal)}{' '}
          <span className="font-sans text-sm font-medium text-muted-foreground">
            kcal · {DIAS[dia - 1]}
          </span>
        </p>
      </div>

      {errores.length > 0 && (
        <ul
          role="alert"
          className="list-disc space-y-1 rounded-md bg-destructive/10 p-3 pl-7 text-sm font-medium text-destructive"
        >
          {errores.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <div className="flex justify-end gap-2 border-t pt-4">
        <Button variant="outline" onClick={() => navigate(-1)}>
          Cancelar
        </Button>
        <Button variant="accent" onClick={enviar} disabled={guardar.isPending}>
          {guardar.isPending ? 'Guardando…' : existeMes ? 'Guardar nueva versión' : 'Guardar plan'}
        </Button>
      </div>
    </div>
  )
}

export default function DietaEditorPage() {
  const { id = '' } = useParams()
  const alumno = useAlumno(id)
  const dietas = useDietas(id)
  return (
    <>
      <PageHeader
        title="Plan de alimentación"
        description={alumno.data ? `Alumno: ${alumno.data.nombre}` : undefined}
      />
      <DataState
        query={dietas}
        isEmpty={() => false}
        empty={null}
        skeleton={<Skeleton className="h-96" />}
      >
        {(planes) => {
          const reciente = [...planes].sort(
            (a, b) => b.mes.localeCompare(a.mes) || b.version - a.version,
          )[0]
          return <Editor alumnoId={id} base={reciente} planes={planes} />
        }}
      </DataState>
    </>
  )
}
