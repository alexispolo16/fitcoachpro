import { Medal } from 'lucide-react'
import { useMemo } from 'react'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { ProgressBar } from '@/shared/components/ProgressBar'
import { Stat } from '@/shared/components/Stat'
import { Table, TBody, TD, TH, THead, TR } from '@/shared/components/ui/table'
import { formatFecha, formatNum } from '@/shared/utils/format'
import { useInsignias, useRetos } from '../hooks'
import { resumenRetos } from '../utils'

/** Indicadores globales: % de alumnos que alcanzaron retos y % de retos cumplidos. */
export function ResumenRetosStats() {
  const query = useRetos()
  return (
    <DataState query={query} isEmpty={() => false} empty={null} skeleton={<div className="h-32" />}>
      {(retos) => {
        const r = resumenRetos(retos)
        return (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Stat
              tone="accent"
              label="Alumnos que alcanzaron al menos un reto"
              value={r.pctAlumnos}
              unit="%"
              hint={`${r.alumnosConCumplido} de ${r.alumnosConRetos} alumnos con retos`}
            />
            <Stat
              label="Retos cumplidos"
              value={r.pctRetos}
              unit="%"
              hint={`${r.retosCumplidos} de ${r.totalRetos} retos`}
            />
            <Stat
              label="Retos pendientes"
              value={r.totalRetos - r.retosCumplidos}
              hint="En curso o vencidos"
              className="sm:col-span-2 lg:col-span-1"
            />
          </div>
        )
      }}
    </DataState>
  )
}

/** Qué reto cumplió cada alumno y cuándo. */
export function RetosCumplidos({ nombres }: { nombres: Map<string, string> }) {
  const retos = useRetos()
  const insignias = useInsignias()
  const filas = useMemo(
    () =>
      (retos.data ?? [])
        .filter((r) => r.valorActual >= r.valorMeta)
        .map((r) => ({
          reto: r,
          fecha: insignias.data?.find((i) => i.retoId === r.id)?.obtenidaEn,
        }))
        .sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? '')),
    [retos.data, insignias.data],
  )
  return (
    <DataState
      query={retos}
      isEmpty={() => filas.length === 0}
      empty={
        <EmptyState
          title="Todavía no hay retos cumplidos"
          description="Cuando un alumno alcance su meta, aparecerá aquí."
        />
      }
    >
      {() => (
        <div className="rounded-lg border bg-surface">
          <Table>
            <THead>
              <TR>
                <TH>Alumno</TH>
                <TH>Reto cumplido</TH>
                <TH className="text-right">Meta</TH>
                <TH className="text-right">Logrado el</TH>
              </TR>
            </THead>
            <TBody>
              {filas.map(({ reto, fecha }) => (
                <TR key={reto.id}>
                  <TD className="font-semibold">{nombres.get(reto.alumnoId) ?? 'Alumno'}</TD>
                  <TD>
                    <span className="inline-flex items-center gap-2">
                      <Medal className="size-4 text-accent" aria-hidden />
                      {reto.titulo}
                    </span>
                  </TD>
                  <TD className="num text-right text-base">
                    {formatNum(reto.valorMeta)} {reto.metrica}
                  </TD>
                  <TD className="num text-right text-base">{fecha ? formatFecha(fecha) : '—'}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}
    </DataState>
  )
}

/** % de retos cumplidos por alumno. */
export function RetosPorAlumno({ nombres }: { nombres: Map<string, string> }) {
  const query = useRetos()
  return (
    <DataState
      query={query}
      empty={
        <EmptyState
          title="Aún no hay retos"
          description="Crea retos para ver el cumplimiento por alumno."
        />
      }
    >
      {(retos) => (
        <ul className="divide-y rounded-lg border bg-surface">
          {resumenRetos(retos).porAlumno.map((a) => (
            <li
              key={a.alumnoId}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 p-4 sm:grid-cols-[14rem_1fr_auto]"
            >
              <p className="truncate font-semibold">{nombres.get(a.alumnoId) ?? 'Alumno'}</p>
              <div className="order-last col-span-2 sm:order-none sm:col-span-1">
                <ProgressBar
                  value={a.pct}
                  label={`Retos cumplidos de ${nombres.get(a.alumnoId) ?? 'alumno'}`}
                />
              </div>
              <p className="text-right">
                <span className="num text-3xl leading-none">{a.pct}</span>
                <span className="text-sm font-medium text-muted-foreground">
                  % · {a.cumplidos}/{a.total}
                </span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </DataState>
  )
}
