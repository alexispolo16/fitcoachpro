import { ArrowDown, ArrowUp, FileDown, Printer } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAlumnos } from '@/modules/alumnos/hooks'
import { DataState, EmptyState } from '@/shared/components/DataState'
import { PageHeader } from '@/shared/components/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { Input, Select } from '@/shared/components/ui/input'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Label } from '@/shared/components/ui/label'
import { addDays, formatFecha, hoyISO } from '@/shared/utils/format'
import { useComparativo } from '../hooks'
import { exportarComparativoPDF } from '../pdf'
import { filasComparativo } from '../utils'

export default function ReportePage() {
  const alumnos = useAlumnos()
  const [alumnoId, setAlumnoId] = useState('')
  const [desde, setDesde] = useState(addDays(hoyISO(), -29))
  const [hasta, setHasta] = useState(hoyISO())
  const [exportando, setExportando] = useState(false)
  const query = useComparativo({ alumnoId, desde, hasta })
  const rangoInvalido = desde > hasta

  const exportar = async () => {
    if (!query.data) return
    setExportando(true)
    try {
      await exportarComparativoPDF(query.data)
    } catch {
      toast.error('No se pudo generar el PDF. Inténtalo de nuevo.')
    } finally {
      setExportando(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Reporte comparativo"
        description="Periodo actual frente al periodo anterior de igual duración."
        actions={
          <div className="no-print flex gap-2">
            <Button variant="outline" onClick={() => window.print()} disabled={!query.data}>
              <Printer className="size-4" /> Imprimir
            </Button>
            <Button variant="accent" onClick={exportar} disabled={!query.data || exportando}>
              <FileDown className="size-4" /> {exportando ? 'Generando…' : 'Exportar PDF'}
            </Button>
          </div>
        }
      />

      <div className="no-print mb-5 grid gap-3 rounded-lg border bg-surface p-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="rep-alumno">Alumno</Label>
          <Select id="rep-alumno" value={alumnoId} onChange={(e) => setAlumnoId(e.target.value)}>
            <option value="">Elige un alumno</option>
            {alumnos.data?.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rep-desde">Desde</Label>
          <Input
            id="rep-desde"
            type="date"
            value={desde}
            max={hasta}
            onChange={(e) => setDesde(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rep-hasta">Hasta</Label>
          <Input
            id="rep-hasta"
            type="date"
            value={hasta}
            max={hoyISO()}
            onChange={(e) => setHasta(e.target.value)}
          />
        </div>
        {rangoInvalido && (
          <p role="alert" className="text-sm font-medium text-destructive sm:col-span-3">
            La fecha «desde» debe ser anterior a «hasta».
          </p>
        )}
      </div>

      {!alumnoId ? (
        <EmptyState
          title="Elige un alumno"
          description="Selecciona un alumno y un periodo para generar el reporte."
        />
      ) : (
        <DataState
          query={query}
          isEmpty={() => false}
          empty={null}
          skeleton={<Skeleton className="h-96" />}
        >
          {(c) => (
            <article className="rounded-lg border bg-surface p-5 print:border-0 print:p-0">
              <header className="mb-4 border-b pb-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  FitCoach Pro · Reporte de avance
                </p>
                <h2 className="font-display text-3xl font-bold uppercase">{c.alumno.nombre}</h2>
                <p className="text-sm text-muted-foreground">
                  Actual:{' '}
                  <span className="num text-base text-foreground">
                    {formatFecha(c.actual.desde)} – {formatFecha(c.actual.hasta)}
                  </span>{' '}
                  · Anterior:{' '}
                  <span className="num text-base text-foreground">
                    {formatFecha(c.anterior.desde)} – {formatFecha(c.anterior.hasta)}
                  </span>
                </p>
              </header>
              <div className="space-y-6">
                {filasComparativo(c).map((s) => (
                  <section key={s.titulo} className="break-inside-avoid">
                    <h3 className="mb-1 font-display text-xl font-semibold uppercase">
                      {s.titulo}
                    </h3>
                    <table className="w-full text-sm">
                      <thead className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                        <tr>
                          <th scope="col" className="py-1.5 pr-2">
                            Métrica
                          </th>
                          <th scope="col" className="px-2 text-right">
                            Anterior
                          </th>
                          <th scope="col" className="px-2 text-right">
                            Actual
                          </th>
                          <th scope="col" className="pl-2 text-right">
                            Variación
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {s.filas.map((f) => (
                          <tr key={f.metrica}>
                            <th scope="row" className="py-2 pr-2 text-left font-medium">
                              {f.metrica}
                            </th>
                            <td className="num px-2 text-right text-base">{f.anterior}</td>
                            <td className="num px-2 text-right text-base">{f.actual}</td>
                            <td className="num pl-2 text-right text-base">
                              {f.delta == null ? (
                                '—'
                              ) : (
                                <span className="inline-flex items-center gap-1">
                                  {f.deltaNum! > 0 ? (
                                    <ArrowUp className="size-3.5" aria-hidden />
                                  ) : f.deltaNum! < 0 ? (
                                    <ArrowDown className="size-3.5" aria-hidden />
                                  ) : null}
                                  {f.delta}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>
                ))}
              </div>
              <p className="print-only mt-6 text-xs text-muted-foreground">
                Generado el {formatFecha(hoyISO())}
              </p>
            </article>
          )}
        </DataState>
      )}
    </>
  )
}
