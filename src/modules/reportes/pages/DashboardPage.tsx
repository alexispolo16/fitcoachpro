import { AlertTriangle, Clock, Plus, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useUsoPlan } from '@/modules/admin/hooks'
import { useAuth } from '@/modules/auth/AuthContext'
import { Avatar } from '@/modules/alumnos/components/Avatar'
import { ProgressBar } from '@/shared/components/ProgressBar'
import { DataState } from '@/shared/components/DataState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { formatFecha, formatNum } from '@/shared/utils/format'
import { progresoReto } from '@/modules/retos/utils'
import { useDashboard } from '../hooks'

const axis = { fontSize: 12, fill: 'hsl(var(--muted-foreground))' }

export default function DashboardPage() {
  const { user } = useAuth()
  const query = useDashboard()
  const plan = useUsoPlan()

  return (
    <>
      <PageHeader
        title={`Hola, ${user?.nombre.split(' ')[0] ?? ''}`}
        description="Esto necesita tu atención hoy."
        actions={
          <Button asChild variant="accent">
            <Link to="/app/alumnos/nuevo">
              <Plus className="size-4" /> Nuevo alumno
            </Link>
          </Button>
        }
      />
      <DataState
        query={query}
        isEmpty={() => false}
        empty={null}
        skeleton={<Skeleton className="h-96" />}
      >
        {(d) => (
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
              <div className="flex flex-col justify-between rounded-lg bg-accent p-5 text-accent-foreground">
                <div>
                  <p className="text-sm font-semibold">Alumnos activos</p>
                  <p className="num text-8xl leading-none">{d.alumnosActivos}</p>
                </div>
                {plan.data && (
                  <div className="mt-6 [&>div>div]:bg-accent-foreground [&>div]:bg-accent-foreground/25">
                    <ProgressBar
                      value={Math.min(
                        100,
                        Math.round((plan.data.alumnosActivos / plan.data.limite) * 100),
                      )}
                      label="Uso del plan"
                    />
                    <p className="mt-2 text-xs font-semibold">
                      Plan {plan.data.plan.nombre}: {plan.data.alumnosActivos} de {plan.data.limite}{' '}
                      alumnos
                    </p>
                  </div>
                )}
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Asistencia de esta semana</CardTitle>
                  <p className="num text-4xl leading-none">
                    {d.asistenciaSemanalPct ?? '—'}
                    {d.asistenciaSemanalPct != null && (
                      <span className="font-sans text-sm font-medium">%</span>
                    )}
                  </p>
                </CardHeader>
                <CardContent>
                  <div
                    className="h-56"
                    role="img"
                    aria-label="Asistencia por día de la semana actual"
                  >
                    <ResponsiveContainer>
                      <BarChart
                        data={d.asistenciaSemanal}
                        margin={{ top: 8, right: 0, bottom: 0, left: -24 }}
                      >
                        <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="dia" tick={axis} tickLine={false} axisLine={false} />
                        <YAxis
                          allowDecimals={false}
                          tick={axis}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: 'hsl(var(--muted))' }}
                          contentStyle={{
                            background: 'hsl(var(--surface))',
                            border: '1px solid hsl(var(--border))',
                            borderRadius: 6,
                            fontSize: 13,
                          }}
                        />
                        <Bar
                          dataKey="asistio"
                          name="Asistió"
                          stackId="a"
                          fill="hsl(var(--chart-2))"
                          radius={[0, 0, 0, 0]}
                        />
                        <Bar
                          dataKey="falto"
                          name="Faltó"
                          stackId="a"
                          fill="hsl(var(--chart-1))"
                          radius={[3, 3, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="mt-1 flex gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <span className="size-2.5 rounded-sm bg-chart-2" />
                      Asistió
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="size-2.5 rounded-sm bg-chart-1" />
                      Faltó
                    </span>
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="size-4" aria-hidden /> Próximas sesiones hoy
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {d.sesionesHoy.length === 0 ? (
                    <p className="py-4 text-sm text-muted-foreground">Hoy no tienes sesiones.</p>
                  ) : (
                    <ul className="divide-y">
                      {d.sesionesHoy.map((s) => (
                        <li key={s.id} className="flex items-center gap-3 py-2.5">
                          <span className="num w-14 shrink-0 text-2xl">{s.hora}</span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{s.alumnoNombre}</p>
                            <p className="text-xs text-muted-foreground">
                              {s.sedeNombre} · {s.duracionMin} min
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="size-4 text-warning" aria-hidden /> Alumnos con faltas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {d.alumnosConFaltas.length === 0 ? (
                    <p className="py-4 text-sm text-muted-foreground">
                      Nadie acumula faltas en los últimos 14 días.
                    </p>
                  ) : (
                    <ul className="divide-y">
                      {d.alumnosConFaltas.map((a) => (
                        <li key={a.id} className="flex items-center gap-3 py-2">
                          <Avatar nombre={a.nombre} className="size-9 text-base" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{a.nombre}</p>
                            <p className="text-xs text-muted-foreground">
                              {a.faltas} faltas en 14 días
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="size-4 text-warning" aria-hidden /> Sin medición en 30
                    días
                  </CardTitle>
                  <span className="num text-3xl leading-none">{d.sinMedicion30d.length}</span>
                </CardHeader>
                <CardContent>
                  {d.sinMedicion30d.length === 0 ? (
                    <p className="py-4 text-sm text-muted-foreground">
                      Todos tus alumnos tienen medidas al día.
                    </p>
                  ) : (
                    <ul className="divide-y">
                      {d.sinMedicion30d.map((a) => (
                        <li key={a.id} className="flex items-center gap-3 py-2">
                          <Avatar nombre={a.nombre} className="size-9 text-base" />
                          <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                            {a.nombre}
                          </span>
                          <Button asChild size="sm" variant="outline">
                            <Link to={`/app/alumnos/${a.id}?tab=medidas`}>Medir</Link>
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Trophy className="size-4" aria-hidden /> Retos por cumplirse (14 días)
                  </CardTitle>
                  <span className="num text-3xl leading-none">{d.retosPorCumplir.length}</span>
                </CardHeader>
                <CardContent>
                  {d.retosPorCumplir.length === 0 ? (
                    <p className="py-4 text-sm text-muted-foreground">
                      No hay retos que venzan pronto.
                    </p>
                  ) : (
                    <ul className="divide-y">
                      {d.retosPorCumplir.map((r) => (
                        <li key={r.id} className="py-2.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="truncate text-sm font-semibold">{r.titulo}</p>
                            <p className="num shrink-0 text-lg">
                              {formatNum(r.valorActual)}/{formatNum(r.valorMeta)} {r.metrica}
                            </p>
                          </div>
                          <p className="mb-1.5 text-xs text-muted-foreground">
                            {r.alumnoNombre} · vence {formatFecha(r.fechaLimite)}
                          </p>
                          <ProgressBar value={progresoReto(r)} label={`Progreso de ${r.titulo}`} />
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </DataState>
    </>
  )
}
