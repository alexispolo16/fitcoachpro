import { useState } from 'react'
import { Table, TBody, TD, TH, THead, TR } from '@/shared/components/ui/table'
import { cn } from '@/shared/utils/cn'
import { DIAS } from '@/shared/utils/format'
import { redondear, totalesDia } from '../utils'
import type { PlanAlimentacion } from '../types'

/** Plan de un mes: selector de día, comidas y totales de kcal y macros. */
export function DietaView({ plan }: { plan: PlanAlimentacion }) {
  const [dia, setDia] = useState(1)
  const comidas = plan.comidas.filter((c) => c.dia === dia)
  const t = totalesDia(plan.comidas, dia)

  return (
    <div className="space-y-3">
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
            {d.slice(0, 3)}
          </button>
        ))}
      </div>

      {comidas.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Sin comidas para este día.
        </p>
      ) : (
        <div className="rounded-lg border bg-surface">
          <Table>
            <THead>
              <TR>
                <TH>Comida</TH>
                <TH className="text-right">Porc.</TH>
                <TH className="text-right">Kcal</TH>
                <TH className="text-right">P</TH>
                <TH className="text-right">C</TH>
                <TH className="text-right">G</TH>
              </TR>
            </THead>
            <TBody>
              {comidas.map((c) => (
                <TR key={c.id}>
                  <TD>
                    <p className="text-xs font-semibold text-muted-foreground">{c.tipo}</p>
                    <p className="font-medium">{c.descripcion}</p>
                  </TD>
                  <TD className="num text-right">{c.porciones}</TD>
                  <TD className="num text-right">{redondear(c.kcal * c.porciones)}</TD>
                  <TD className="num text-right">{redondear(c.proteinaG * c.porciones)}</TD>
                  <TD className="num text-right">{redondear(c.carbosG * c.porciones)}</TD>
                  <TD className="num text-right">{redondear(c.grasasG * c.porciones)}</TD>
                </TR>
              ))}
            </TBody>
            <tfoot>
              <tr className="border-t-2 bg-muted/50 font-semibold">
                <td className="px-3 py-3">Total del día</td>
                <td />
                <td className="num px-3 py-3 text-right text-2xl">
                  {redondear(t.kcal)} <span className="font-sans text-xs font-medium">kcal</span>
                </td>
                <td className="num px-3 py-3 text-right">{redondear(t.proteinaG)} g</td>
                <td className="num px-3 py-3 text-right">{redondear(t.carbosG)} g</td>
                <td className="num px-3 py-3 text-right">{redondear(t.grasasG)} g</td>
              </tr>
            </tfoot>
          </Table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        P = proteína, C = carbohidratos, G = grasas (gramos). Los valores ya multiplican por
        porciones.
      </p>
    </div>
  )
}
