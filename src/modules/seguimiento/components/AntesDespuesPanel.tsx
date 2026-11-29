import { ArrowDown, ArrowUp, Minus } from 'lucide-react'
import { useState } from 'react'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { Label } from '@/shared/components/ui/label'
import { Select } from '@/shared/components/ui/input'
import { Table, TBody, TD, TH, THead, TR } from '@/shared/components/ui/table'
import { diffDays, formatFecha, formatNum } from '@/shared/utils/format'
import { useMediciones } from '../hooks'
import { compararMediciones } from '../utils'

/** Antes y después: primera medición (o la que elijas) frente a la más reciente. */
export function AntesDespuesPanel({ alumnoId }: { alumnoId: string }) {
  const query = useMediciones(alumnoId)
  const [antesId, setAntesId] = useState<string>()

  return (
    <DataState
      query={query}
      isEmpty={(d) => d.length < 2}
      empty={
        <EmptyState
          title="Aún no hay un «antes y después»"
          description="Necesitas al menos dos mediciones para comparar. Tu entrenador las registra en cada control."
        />
      }
    >
      {(todas) => {
        const despues = todas[todas.length - 1]
        const candidatas = todas.slice(0, -1)
        const antes = candidatas.find((m) => m.id === antesId) ?? candidatas[0]
        const filas = compararMediciones(antes, despues)
        const pesoDelta = despues.pesoKg - antes.pesoKg

        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Han pasado{' '}
                <span className="num text-xl text-foreground">
                  {diffDays(despues.fecha, antes.fecha)}
                </span>{' '}
                días entre ambas mediciones.
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="antes">Comparar contra</Label>
                <Select
                  id="antes"
                  className="w-48"
                  value={antes.id}
                  onChange={(e) => setAntesId(e.target.value)}
                >
                  {candidatas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {formatFecha(m.fecha)}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
              <div className="rounded-lg border bg-surface p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Antes · {formatFecha(antes.fecha)}
                </p>
                <p className="num mt-2 text-7xl leading-none">
                  {formatNum(antes.pesoKg)}
                  <span className="ml-1 text-xl font-medium text-muted-foreground">kg</span>
                </p>
                <p className="mt-2 text-sm text-muted-foreground">IMC {antes.imc}</p>
              </div>
              <div className="grid place-items-center">
                <span className="num rounded-full bg-foreground px-4 py-2 text-2xl text-background">
                  {pesoDelta === 0
                    ? '='
                    : `${pesoDelta > 0 ? '+' : '−'}${formatNum(Math.abs(pesoDelta))} kg`}
                </span>
              </div>
              <div className="rounded-lg bg-accent p-5 text-accent-foreground">
                <p className="text-xs font-semibold uppercase tracking-wide opacity-90">
                  Ahora · {formatFecha(despues.fecha)}
                </p>
                <p className="num mt-2 text-7xl leading-none">
                  {formatNum(despues.pesoKg)}
                  <span className="ml-1 text-xl font-medium opacity-80">kg</span>
                </p>
                <p className="mt-2 text-sm opacity-90">IMC {despues.imc}</p>
              </div>
            </div>

            <div className="rounded-lg border bg-surface">
              <Table>
                <THead>
                  <TR>
                    <TH>Medida</TH>
                    <TH className="text-right">Antes</TH>
                    <TH className="text-right">Ahora</TH>
                    <TH className="text-right">Cambio</TH>
                  </TR>
                </THead>
                <TBody>
                  {filas.map((f) => (
                    <TR key={f.label}>
                      <TD className="font-medium">{f.label}</TD>
                      <TD className="num text-right text-base">
                        {f.antes == null ? '—' : `${formatNum(f.antes)} ${f.unit}`.trim()}
                      </TD>
                      <TD className="num text-right text-base">
                        {f.despues == null ? '—' : `${formatNum(f.despues)} ${f.unit}`.trim()}
                      </TD>
                      <TD className="num text-right text-base">
                        {f.delta == null ? (
                          '—'
                        ) : f.delta === 0 ? (
                          <span className="inline-flex items-center gap-1 text-muted-foreground">
                            <Minus className="size-3.5" aria-hidden />
                            igual
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            {f.delta > 0 ? (
                              <ArrowUp className="size-3.5" aria-hidden />
                            ) : (
                              <ArrowDown className="size-3.5" aria-hidden />
                            )}
                            {formatNum(Math.abs(f.delta))} {f.unit}
                          </span>
                        )}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          </div>
        )
      }}
    </DataState>
  )
}
