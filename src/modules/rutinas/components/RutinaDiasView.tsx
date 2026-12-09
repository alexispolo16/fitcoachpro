import { Table, TBody, TD, TH, THead, TR } from '@/shared/components/ui/table'
import { nombreDia } from '@/shared/utils/format'
import { useEjercicios } from '../hooks'
import type { DiaRutina } from '../types'

/** Vista de solo lectura de los días de una rutina, estilo planilla. */
export function RutinaDiasView({ dias }: { dias: DiaRutina[] }) {
  const { data: ejercicios = [] } = useEjercicios()
  const nombre = (id: string) => ejercicios.find((e) => e.id === id)?.nombre ?? 'Ejercicio'
  return (
    <div className="space-y-3">
      {[...dias]
        .sort((a, b) => a.diaSemana - b.diaSemana)
        .map((d) => (
          <section key={d.id} className="rounded-lg border bg-surface">
            <h4 className="flex items-baseline gap-2 border-b px-4 py-2.5">
              <span className="font-display text-xl font-semibold">{d.nombre}</span>
              <span className="text-xs font-semibold text-muted-foreground">
                {nombreDia(d.diaSemana)}
              </span>
            </h4>
            <Table>
              <THead>
                <TR>
                  <TH>Ejercicio</TH>
                  <TH className="text-right">Series × reps</TH>
                  <TH className="text-right">Carga</TH>
                  <TH className="text-right">Descanso</TH>
                </TR>
              </THead>
              <TBody>
                {d.ejercicios.map((e) => (
                  <TR key={e.id}>
                    <TD className="font-medium">
                      {nombre(e.ejercicioId)}
                      {e.notas && (
                        <span className="block text-xs font-normal text-muted-foreground">
                          {e.notas}
                        </span>
                      )}
                    </TD>
                    <TD className="num text-right">
                      {e.series} × {e.repeticiones}
                    </TD>
                    <TD className="num text-right">{e.cargaKg ? `${e.cargaKg} kg` : 'Libre'}</TD>
                    <TD className="num text-right">{e.descansoSeg} s</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </section>
        ))}
    </div>
  )
}
