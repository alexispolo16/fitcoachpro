import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/client'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { Stat } from '@/shared/components/Stat'
import { Button } from '@/shared/components/ui/button'
import { Table, TBody, TD, TH, THead, TR } from '@/shared/components/ui/table'
import { formatFecha, formatNum } from '@/shared/utils/format'
import { categoriaIMC, diferencia } from '@/shared/utils/health'
import { useEliminarMedicion, useMediciones } from '../hooks'
import { EXTREMIDADES, type Medicion } from '../types'
import { MedicionDialog } from './MedicionDialog'

/** Variación respecto a la medición anterior. Subir o bajar no es bueno ni malo por sí solo: va neutro. */
export function Delta({ value, unit }: { value: number | null; unit: string }) {
  if (value == null) return <span className="text-muted-foreground">—</span>
  if (value === 0) return <span className="text-muted-foreground">sin cambio</span>
  return (
    <span className="num text-sm">
      {value > 0 ? '▲' : '▼'} {formatNum(Math.abs(value))} {unit}
    </span>
  )
}

export function MedicionesPanel({
  alumnoId,
  editable = true,
}: {
  alumnoId: string
  editable?: boolean
}) {
  const query = useMediciones(alumnoId)
  const eliminar = useEliminarMedicion()
  const [abierto, setAbierto] = useState(false)
  const [aBorrar, setABorrar] = useState<Medicion | null>(null)
  const ultima = query.data?.length ? query.data[query.data.length - 1] : undefined

  const borrar = () =>
    aBorrar &&
    eliminar.mutate(aBorrar.id, {
      onSuccess: () => {
        toast.success('Medición eliminada')
        setABorrar(null)
      },
      onError: (e) => toast.error(errorMessage(e)),
    })

  return (
    <>
      <DataState
        query={query}
        empty={
          <EmptyState
            title="Sin mediciones todavía"
            description="Registra la primera medición para ver el IMC y la evolución."
            action={
              editable && (
                <Button variant="accent" onClick={() => setAbierto(true)}>
                  Registrar medición
                </Button>
              )
            }
          />
        }
      >
        {(asc) => {
          const desc = [...asc].reverse()
          const [ult, prev] = desc
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                <Stat
                  label="Peso actual"
                  value={formatNum(ult.pesoKg)}
                  unit="kg"
                  hint={<Delta value={diferencia(ult.pesoKg, prev?.pesoKg)} unit="kg" />}
                  tone="accent"
                />
                <Stat label="IMC" value={ult.imc} hint={categoriaIMC(ult.imc)} />
                <Stat
                  label="Estatura"
                  value={ult.estaturaCm}
                  unit="cm"
                  className="col-span-2 lg:col-span-1"
                />
              </div>

              {editable && (
                <div className="flex justify-end">
                  <Button variant="accent" onClick={() => setAbierto(true)}>
                    <Plus className="size-4" /> Registrar medición
                  </Button>
                </div>
              )}

              <div className="rounded-lg border bg-surface">
                <Table>
                  <THead>
                    <TR>
                      <TH>Fecha</TH>
                      <TH className="text-right">Peso</TH>
                      <TH className="text-right">Δ peso</TH>
                      <TH className="text-right">IMC</TH>
                      <TH className="text-right">Grasa</TH>
                      <TH className="text-right">Cintura</TH>
                      <TH className="text-right">Cadera</TH>
                      <TH className="text-right">Pecho</TH>
                      {editable && (
                        <TH>
                          <span className="sr-only">Acciones</span>
                        </TH>
                      )}
                    </TR>
                  </THead>
                  <TBody>
                    {desc.map((m, i) => (
                      <TR key={m.id}>
                        <TD className="whitespace-nowrap font-medium">{formatFecha(m.fecha)}</TD>
                        <TD className="num whitespace-nowrap text-right">
                          {formatNum(m.pesoKg)} kg
                        </TD>
                        <TD className="whitespace-nowrap text-right">
                          <Delta value={diferencia(m.pesoKg, desc[i + 1]?.pesoKg)} unit="kg" />
                        </TD>
                        <TD className="num text-right">{m.imc}</TD>
                        <TD className="num text-right">
                          {m.grasaPct != null ? `${formatNum(m.grasaPct)} %` : '—'}
                        </TD>
                        <TD className="num text-right">{m.cinturaCm ?? '—'}</TD>
                        <TD className="num text-right">{m.caderaCm ?? '—'}</TD>
                        <TD className="num text-right">{m.pechoCm ?? '—'}</TD>
                        {editable && (
                          <TD className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Eliminar medición del ${formatFecha(m.fecha)}`}
                              onClick={() => setABorrar(m)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </TD>
                        )}
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </div>
              <section className="rounded-lg border bg-surface" aria-labelledby="extremidades">
                <h3 id="extremidades" className="border-b px-4 py-2.5 text-sm font-semibold">
                  Extremidades · derecho (D) / izquierdo (I), en cm
                </h3>
                <Table>
                  <THead>
                    <TR>
                      <TH rowSpan={2}>Fecha</TH>
                      {EXTREMIDADES.map((e) => (
                        <TH key={e.label} colSpan={2} className="text-center">
                          {e.label}
                        </TH>
                      ))}
                    </TR>
                    <TR>
                      {EXTREMIDADES.flatMap((e) => [
                        <TH key={e.der} className="text-right">
                          D
                        </TH>,
                        <TH key={e.izq} className="text-right">
                          I
                        </TH>,
                      ])}
                    </TR>
                  </THead>
                  <TBody>
                    {desc.map((m) => (
                      <TR key={m.id}>
                        <TD className="whitespace-nowrap font-medium">{formatFecha(m.fecha)}</TD>
                        {EXTREMIDADES.flatMap((e) => [
                          <TD key={e.der} className="num text-right">
                            {m[e.der] ?? '—'}
                          </TD>,
                          <TD key={e.izq} className="num text-right">
                            {m[e.izq] ?? '—'}
                          </TD>,
                        ])}
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </section>
              <p className="text-xs text-muted-foreground">
                Medidas en cm, peso en kg. Δ compara con la medición anterior.
              </p>
            </div>
          )
        }}
      </DataState>

      {editable && (
        <MedicionDialog
          alumnoId={alumnoId}
          open={abierto}
          onOpenChange={setAbierto}
          ultima={ultima}
        />
      )}
      <ConfirmDialog
        open={!!aBorrar}
        onOpenChange={(o) => !o && setABorrar(null)}
        title="¿Eliminar esta medición?"
        description={`Se borrará la medición del ${formatFecha(aBorrar?.fecha)}. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        destructive
        loading={eliminar.isPending}
        onConfirm={borrar}
      />
    </>
  )
}
