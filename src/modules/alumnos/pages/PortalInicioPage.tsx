import { ArrowRight, CalendarDays, Medal, Target, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { HorariosAlumnoPanel } from '@/modules/agenda/components/HorariosAlumnoPanel'
import { useAuth } from '@/modules/auth/AuthContext'
import { useRetos, useInsignias } from '@/modules/retos/hooks'
import { RetoCard } from '@/modules/retos/components/RetoCard'
import { estadoReto } from '@/modules/retos/utils'
import { AntesDespuesPanel } from '@/modules/seguimiento/components/AntesDespuesPanel'
import { Grafica } from '@/modules/seguimiento/components/ProgresoPanel'
import { useMediciones } from '@/modules/seguimiento/hooks'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { ProgressBar } from '@/shared/components/ProgressBar'
import { Stat } from '@/shared/components/Stat'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { formatFecha, formatNum } from '@/shared/utils/format'
import { avanceHaciaObjetivo } from '@/shared/utils/health'
import { useAlumno } from '../hooks'

function Resumen({ alumnoId }: { alumnoId: string }) {
  const alumno = useAlumno(alumnoId)
  const meds = useMediciones(alumnoId)
  const retos = useRetos(alumnoId)
  const insignias = useInsignias(alumnoId)

  const lista = meds.data ?? []
  const primera = lista[0]
  const ultima = lista[lista.length - 1]
  const objetivo = alumno.data?.pesoObjetivo
  const avance =
    primera && ultima && objetivo != null
      ? avanceHaciaObjetivo(primera.pesoKg, ultima.pesoKg, objetivo)
      : null
  const cumplidos = retos.data?.filter((r) => estadoReto(r) === 'cumplido').length ?? 0
  const enCurso = retos.data?.filter((r) => estadoReto(r) === 'en_curso') ?? []

  return (
    <div className="space-y-6">
      <section aria-label="Resumen" className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Stat
          tone="accent"
          label="Avance a tu peso objetivo"
          value={avance ?? '—'}
          unit={avance != null ? '%' : undefined}
          hint={
            objetivo != null ? `Meta: ${formatNum(objetivo)} kg` : 'Tu entrenador definirá tu meta'
          }
        />
        <Stat
          label="Peso actual"
          value={ultima ? formatNum(ultima.pesoKg) : '—'}
          unit="kg"
          hint={ultima ? `Medido el ${formatFecha(ultima.fecha)}` : 'Sin mediciones aún'}
        />
        <Stat label="Retos cumplidos" value={cumplidos} hint={`${enCurso.length} en curso`} />
        <Stat
          label="Insignias"
          value={insignias.data?.length ?? 0}
          hint="Se ganan al cumplir retos"
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="antes-despues">
          <h2 id="antes-despues" className="mb-3 font-display text-2xl font-semibold uppercase">
            Antes y después
          </h2>
          <AntesDespuesPanel alumnoId={alumnoId} />
        </section>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="size-4" aria-hidden /> Tu peso en el tiempo
              </CardTitle>
              {avance != null && (
                <div className="w-32 pt-2">
                  <ProgressBar value={avance} label="Avance al peso objetivo" />
                </div>
              )}
            </CardHeader>
            <CardContent>
              {lista.length >= 2 ? (
                <Grafica data={lista} dataKey="pesoKg" unit="kg" meta={objetivo} />
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Se mostrará con tu segunda medición.
                </p>
              )}
            </CardContent>
          </Card>

          <section aria-labelledby="logros">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="logros" className="font-display text-2xl font-semibold uppercase">
                Mis logros
              </h2>
              <Button asChild variant="ghost" size="sm">
                <Link to="/alumno/progreso?tab=retos">
                  Ver todos <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
            <DataState
              query={insignias}
              empty={
                <EmptyState
                  title="Tu primera insignia está cerca"
                  description="Cumple un reto y aparecerá aquí."
                />
              }
            >
              {(lista) => (
                <ul className="grid grid-cols-2 gap-3">
                  {lista.slice(0, 4).map((i) => (
                    <li
                      key={i.id}
                      className="flex flex-col items-center gap-2 rounded-lg border bg-surface p-4 text-center"
                    >
                      <span className="grid size-12 place-items-center rounded-full bg-accent text-accent-foreground">
                        <Medal className="size-6" aria-hidden />
                      </span>
                      <p className="font-display text-lg font-semibold leading-tight">{i.titulo}</p>
                      <p className="text-xs text-muted-foreground">{formatFecha(i.obtenidaEn)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </DataState>
          </section>
        </div>
      </div>

      <section aria-labelledby="mi-horario">
        <h2
          id="mi-horario"
          className="mb-3 flex items-center gap-2 font-display text-2xl font-semibold uppercase"
        >
          <CalendarDays className="size-5" aria-hidden /> Mi horario
        </h2>
        <HorariosAlumnoPanel
          alumno={{ id: alumnoId, nombre: alumno.data?.nombre ?? '' }}
          editable={false}
        />
      </section>

      <section aria-labelledby="retos-curso">
        <h2
          id="retos-curso"
          className="mb-3 flex items-center gap-2 font-display text-2xl font-semibold uppercase"
        >
          <Trophy className="size-5" aria-hidden /> Retos en curso
        </h2>
        {enCurso.length === 0 ? (
          <EmptyState
            title="No tienes retos activos"
            description="Tu entrenador te propondrá nuevas metas."
          />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {enCurso.map((r) => (
              <RetoCard key={r.id} reto={r} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default function PortalInicioPage() {
  const { user } = useAuth()
  return (
    <>
      <p className="text-sm font-semibold text-muted-foreground">Tu panel</p>
      <h1 className="mb-5 font-display text-4xl font-bold uppercase leading-none sm:text-5xl">
        Hola, {user?.nombre.split(' ')[0]}
      </h1>
      {user?.alumnoId && <Resumen alumnoId={user.alumnoId} />}
    </>
  )
}
