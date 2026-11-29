import { useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAlumno } from '@/modules/alumnos/hooks'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { ProgressBar } from '@/shared/components/ProgressBar'
import { Stat } from '@/shared/components/Stat'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Select } from '@/shared/components/ui/input'
import { formatFecha, formatNum } from '@/shared/utils/format'
import { avanceHaciaObjetivo, diferencia } from '@/shared/utils/health'
import { useMediciones } from '../hooks'
import { CAMPOS_MEDIDA, type CampoMedida, type Medicion } from '../types'
import { Delta } from './MedicionesPanel'

const axis = { fontSize: 12, fill: 'hsl(var(--muted-foreground))' }

export function Grafica({
  data,
  dataKey,
  unit,
  meta,
}: {
  data: Medicion[]
  dataKey: string
  unit: string
  meta?: number
}) {
  const rows = data
    .filter((m) => m[dataKey as keyof Medicion] != null)
    .map((m) => ({
      fecha: formatFecha(m.fecha).slice(0, 5),
      valor: m[dataKey as keyof Medicion] as number,
    }))
  const valores = rows.map((r) => r.valor).concat(meta ?? [])
  return (
    <div className="h-64 w-full" role="img" aria-label={`Gráfica de evolución en ${unit}`}>
      <ResponsiveContainer>
        <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
          <XAxis dataKey="fecha" tick={axis} tickLine={false} axisLine={false} />
          <YAxis
            tick={axis}
            tickLine={false}
            axisLine={false}
            domain={[Math.floor(Math.min(...valores) - 2), Math.ceil(Math.max(...valores) + 2)]}
          />
          <Tooltip
            formatter={(v: number) => [`${formatNum(v)} ${unit}`, '']}
            contentStyle={{
              background: 'hsl(var(--surface))',
              border: '1px solid hsl(var(--border))',
              borderRadius: 6,
              fontSize: 13,
            }}
            separator=""
          />
          {meta != null && (
            <ReferenceLine
              y={meta}
              stroke="hsl(var(--chart-2))"
              strokeDasharray="5 4"
              label={{
                value: `Objetivo ${meta}`,
                position: 'insideTopRight',
                fill: 'hsl(var(--chart-2))',
                fontSize: 12,
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="valor"
            stroke="hsl(var(--chart-1))"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: 'hsl(var(--chart-1))' }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function ProgresoPanel({ alumnoId }: { alumnoId: string }) {
  const alumno = useAlumno(alumnoId)
  const query = useMediciones(alumnoId)
  const [campo, setCampo] = useState<CampoMedida>('cinturaCm')
  const def = CAMPOS_MEDIDA.find((c) => c.key === campo)!

  return (
    <DataState
      query={query}
      isEmpty={(d) => d.length < 1}
      empty={
        <EmptyState
          title="Aún no hay datos de progreso"
          description="Registra al menos una medición para ver las gráficas."
        />
      }
    >
      {(todas) => {
        const primera = todas[0]
        const ult = todas[todas.length - 1]
        const prev = todas[todas.length - 2]
        const objetivo = alumno.data?.pesoObjetivo
        const avance =
          objetivo != null ? avanceHaciaObjetivo(primera.pesoKg, ult.pesoKg, objetivo) : null

        return (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat
                label="Peso actual"
                value={formatNum(ult.pesoKg)}
                unit="kg"
                hint={
                  <>
                    <Delta value={diferencia(ult.pesoKg, prev?.pesoKg)} unit="kg" /> vs.{' '}
                    {prev ? formatFecha(prev.fecha) : 'medición anterior'}
                  </>
                }
                tone="accent"
              />
              <Stat
                label="Cambio total"
                value={formatNum(Math.abs(ult.pesoKg - primera.pesoKg))}
                unit="kg"
                hint={`${ult.pesoKg <= primera.pesoKg ? 'Bajó' : 'Subió'} desde ${formatFecha(primera.fecha)}`}
              />
              <Card className="p-4">
                <p className="text-xs font-semibold text-muted-foreground">
                  Avance al peso objetivo
                </p>
                {avance != null ? (
                  <>
                    <p className="num mt-1 text-5xl leading-none">
                      {avance}
                      <span className="ml-1 text-lg font-medium opacity-70">%</span>
                    </p>
                    <div className="mt-3">
                      <ProgressBar value={avance} label="Avance hacia el peso objetivo" />
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Meta: {objetivo} kg · Inicio: {formatNum(primera.pesoKg)} kg
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Define un peso objetivo en la ficha del alumno para ver el avance.
                  </p>
                )}
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Peso (kg)</CardTitle>
              </CardHeader>
              <CardContent>
                <Grafica data={todas} dataKey="pesoKg" unit="kg" meta={objetivo} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Medidas corporales</CardTitle>
                <Select
                  aria-label="Medida a graficar"
                  className="w-44"
                  value={campo}
                  onChange={(e) => setCampo(e.target.value as CampoMedida)}
                >
                  {CAMPOS_MEDIDA.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </CardHeader>
              <CardContent>
                {todas.some((m) => m[campo] != null) ? (
                  <>
                    <Grafica data={todas} dataKey={campo} unit={def.unit} />
                    <p className="mt-2 text-sm">
                      Diferencia con la medición anterior:{' '}
                      <Delta value={diferencia(ult[campo], prev?.[campo])} unit={def.unit} />
                    </p>
                  </>
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Sin registros de {def.label.toLowerCase()}.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        )
      }}
    </DataState>
  )
}
