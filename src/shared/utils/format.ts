const pad = (n: number) => String(n).padStart(2, '0')

/** ISO (aaaa-mm-dd o con hora) → dd/mm/aaaa, sin desfases de zona horaria. */
export function formatFecha(iso?: string | null): string {
  if (!iso) return '—'
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

export const formatUSD = (n: number) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(n)

export const formatNum = (n: number | null | undefined, digits = 1) =>
  n == null ? '—' : new Intl.NumberFormat('es-EC', { maximumFractionDigits: digits }).format(n)

export const toISODate = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const hoyISO = () => toISODate(new Date())

/** Fecha ISO aaaa-mm-dd → Date en hora local (evita el desfase UTC de new Date(iso)). */
export const parseISO = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (iso: string, days: number) => {
  const d = parseISO(iso)
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

export const diffDays = (a: string, b: string) =>
  Math.round((parseISO(a).getTime() - parseISO(b).getTime()) / 86_400_000)

/** Día de la semana 1 (lunes) … 7 (domingo). */
export const diaSemana = (iso: string) => ((parseISO(iso).getDay() + 6) % 7) + 1

/** Lunes de la semana de la fecha dada. */
export const inicioSemana = (iso: string) => addDays(iso, -(diaSemana(iso) - 1))

export const mesActual = () => hoyISO().slice(0, 7)

export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
/** Semana de trabajo del entrenador: lunes a viernes. */
export const DIAS_LABORALES = DIAS.slice(0, 5)
export const nombreDia = (n: number) => DIAS[n - 1] ?? '—'

export const formatMes = (ym: string) => {
  const [y, m] = ym.split('-').map(Number)
  const nombre = new Date(y, m - 1, 1).toLocaleDateString('es-EC', { month: 'long' })
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} ${y}`
}

export const iniciales = (nombre: string) =>
  nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
