import { formatFecha } from '@/shared/utils/format'
import type { Comparativo } from './types'
import { filasComparativo } from './utils'

/** Exporta el reporte comparativo a PDF. jsPDF se carga bajo demanda para no inflar el bundle inicial. */
export async function exportarComparativoPDF(c: Comparativo) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const margen = 40

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text('FitCoach Pro · Reporte de avance', margen, 56)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text(`Alumno: ${c.alumno.nombre}`, margen, 78)
  doc.text(
    `Periodo actual: ${formatFecha(c.actual.desde)} – ${formatFecha(c.actual.hasta)}   ·   Anterior: ${formatFecha(c.anterior.desde)} – ${formatFecha(c.anterior.hasta)}`,
    margen,
    94,
  )

  let y = 112
  for (const s of filasComparativo(c)) {
    autoTable(doc, {
      startY: y,
      margin: { left: margen, right: margen },
      head: [[s.titulo, 'Anterior', 'Actual', 'Variación']],
      body: s.filas.map((f) => [f.metrica, f.anterior, f.actual, f.delta ?? '—']),
      styles: { font: 'helvetica', fontSize: 10 },
      headStyles: { fillColor: [21, 23, 26] },
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
    })
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 16
  }

  doc.setFontSize(9)
  doc.setTextColor(120)
  doc.text(
    `Generado el ${formatFecha(new Date().toISOString())}`,
    margen,
    doc.internal.pageSize.getHeight() - 30,
  )
  doc.save(`reporte-${c.alumno.nombre.toLowerCase().replace(/\s+/g, '-')}.pdf`)
}
