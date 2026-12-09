import { http } from 'msw'
import type { Aviso } from '@/modules/avisos/types'
import { addDays, diaSemana, diffDays, formatFecha, hoyISO } from '@/shared/utils/format'
import { db, persist } from '../db'
import { auth, myAlumnoIds, myAlumnos, respond, route } from './helpers'
import type { UserRecord } from '../seed'

type Calculado = Omit<Aviso, 'leido'>

/**
 * Recordatorios que se calculan con los datos de hoy (HU22). No se guardan: se recalculan en cada
 * consulta y solo se recuerda si el usuario ya los leyó.
 */
function recordatorios(u: UserRecord): Calculado[] {
  const hoy = hoyISO()
  const ahora = `${hoy}T00:00`
  const lista: Calculado[] = []

  if (u.rol === 'ADMIN') {
    for (const e of db.entrenadores.filter((x) => x.estado === 'por_verificar')) {
      lista.push({
        id: `pago:${e.id}:${e.referenciaPago ?? ''}`,
        tipo: 'pago',
        titulo: `${e.nombre} envió su comprobante`,
        detalle: `Referencia ${e.referenciaPago ?? '—'}. Verifica la transferencia y aprueba el acceso.`,
        fecha: ahora,
        enlace: '/admin/entrenadores',
      })
    }
    return lista
  }

  if (u.rol === 'ENTRENADOR') {
    const ids = myAlumnoIds(u)
    const activos = myAlumnos(u).filter((a) => a.activo)
    const sesiones = db.horarios
      .filter((h) => ids.has(h.alumnoId) && h.dia === diaSemana(hoy))
      .sort((a, b) => a.hora.localeCompare(b.hora))
    if (sesiones.length)
      lista.push({
        id: `sesiones-hoy:${hoy}`,
        tipo: 'sesion',
        titulo: `Hoy tienes ${sesiones.length} ${sesiones.length === 1 ? 'sesión' : 'sesiones'}`,
        detalle: `Empiezas a las ${sesiones[0].hora}.`,
        fecha: ahora,
        enlace: '/app/agenda',
      })
    for (const a of activos) {
      const ult = db.mediciones
        .filter((m) => m.alumnoId === a.id)
        .sort((x, y) => y.fecha.localeCompare(x.fecha))[0]
      if (!ult || diffDays(hoy, ult.fecha) > 30)
        lista.push({
          id: `sin-medicion:${a.id}:${hoy.slice(0, 7)}`,
          tipo: 'medicion',
          titulo: `${a.nombre} lleva más de 30 días sin medición`,
          detalle: ult ? `Última medición: ${formatFecha(ult.fecha)}.` : 'Aún no tiene mediciones.',
          fecha: ahora,
          enlace: `/app/alumnos/${a.id}?tab=medidas`,
        })
      const faltas = db.asistencias.filter(
        (x) =>
          x.alumnoId === a.id &&
          x.estado === 'falto' &&
          x.fecha >= addDays(hoy, -14) &&
          x.fecha <= hoy,
      ).length
      if (faltas >= 2)
        lista.push({
          id: `faltas:${a.id}:${hoy.slice(0, 7)}`,
          tipo: 'asistencia',
          titulo: `${a.nombre} faltó ${faltas} veces en 14 días`,
          detalle: 'Conviene escribirle para retomar la rutina.',
          fecha: ahora,
          enlace: `/app/alumnos/${a.id}?tab=horarios`,
        })
    }
    for (const r of db.retos) {
      if (!ids.has(r.alumnoId) || r.valorActual >= r.valorMeta) continue
      const dias = diffDays(r.fechaLimite, hoy)
      if (dias < 0 || dias > 14) continue
      const al = db.alumnos.find((x) => x.id === r.alumnoId)
      lista.push({
        id: `reto-vence:${r.id}`,
        tipo: 'reto',
        titulo: `Reto por vencer: ${r.titulo}`,
        detalle: `${al?.nombre ?? ''} · vence ${dias === 0 ? 'hoy' : `en ${dias} días`}.`,
        fecha: ahora,
        enlace: '/app/retos',
      })
    }
    return lista
  }

  // ALUMNO
  const alumnoId = u.alumnoId
  if (!alumnoId) return lista
  const sedeDe = (id: string) => db.sedes.find((s) => s.id === id)?.nombre ?? 'tu sede'
  for (const h of db.horarios.filter((x) => x.alumnoId === alumnoId)) {
    if (h.dia === diaSemana(hoy))
      lista.push({
        id: `sesion-hoy:${hoy}:${h.id}`,
        tipo: 'sesion',
        titulo: `Hoy entrenas a las ${h.hora}`,
        detalle: `${sedeDe(h.sedeId)} · ${h.duracionMin} min.`,
        fecha: ahora,
        enlace: '/alumno/entrenamiento',
      })
    else if (h.dia === diaSemana(addDays(hoy, 1)))
      lista.push({
        id: `sesion-manana:${addDays(hoy, 1)}:${h.id}`,
        tipo: 'sesion',
        titulo: `Mañana entrenas a las ${h.hora}`,
        detalle: `${sedeDe(h.sedeId)} · ${h.duracionMin} min.`,
        fecha: ahora,
        enlace: '/alumno/entrenamiento',
      })
  }
  const asig = db.asignaciones.find(
    (x) => x.alumnoId === alumnoId && x.desde <= hoy && x.hasta >= hoy,
  )
  const rutina = db.rutinas.find((r) => r.id === asig?.rutinaId)
  const dia = rutina?.dias.find((d) => d.diaSemana === diaSemana(hoy))
  if (rutina && dia) {
    const ses = db.sesionesRutina.find((s) => s.alumnoId === alumnoId && s.fecha === hoy)
    const hechos = ses?.items.filter((i) => i.hecho).length ?? 0
    if (hechos < dia.ejercicios.length)
      lista.push({
        id: `rutina-hoy:${hoy}`,
        tipo: 'rutina',
        titulo: `Tu rutina de hoy: ${dia.nombre}`,
        detalle: `Llevas ${hechos} de ${dia.ejercicios.length} ejercicios completados.`,
        fecha: ahora,
        enlace: '/alumno/entrenamiento',
      })
  }
  for (const r of db.retos.filter((x) => x.alumnoId === alumnoId && x.valorActual < x.valorMeta)) {
    const dias = diffDays(r.fechaLimite, hoy)
    if (dias >= 0 && dias <= 7)
      lista.push({
        id: `reto-vence:${r.id}`,
        tipo: 'reto',
        titulo: `Tu reto vence ${dias === 0 ? 'hoy' : `en ${dias} días`}`,
        detalle: `${r.titulo} · llevas ${r.valorActual} de ${r.valorMeta} ${r.metrica}.`,
        fecha: ahora,
        enlace: '/alumno/progreso?tab=retos',
      })
  }
  const ult = db.mediciones
    .filter((m) => m.alumnoId === alumnoId)
    .sort((x, y) => y.fecha.localeCompare(x.fecha))[0]
  if (ult && diffDays(hoy, ult.fecha) > 30)
    lista.push({
      id: `sin-medicion:${hoy.slice(0, 7)}`,
      tipo: 'medicion',
      titulo: 'Hace más de 30 días que no te miden',
      detalle: 'Pide a tu entrenador una nueva medición para ver tu avance.',
      fecha: ahora,
      enlace: '/alumno/progreso',
    })
  return lista
}

function avisosDe(u: UserRecord): Aviso[] {
  const propios: Aviso[] = db.avisos
    .filter((a) => a.usuarioId === u.id)
    .map(({ usuarioId: _u, ...a }) => a)
  const calculados: Aviso[] = recordatorios(u).map((a) => ({
    ...a,
    leido: db.avisosLeidos.includes(`${u.id}:${a.id}`),
  }))
  return [...propios, ...calculados].sort(
    (a, b) => Number(a.leido) - Number(b.leido) || b.fecha.localeCompare(a.fecha),
  )
}

export const avisosHandlers = [
  http.get(route('/avisos'), async ({ request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    return respond(avisosDe(a.u))
  }),
  http.post(route('/avisos/leer-todos'), async ({ request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    for (const av of db.avisos) if (av.usuarioId === a.u.id) av.leido = true
    for (const av of avisosDe(a.u)) {
      const k = `${a.u.id}:${av.id}`
      if (!db.avisosLeidos.includes(k)) db.avisosLeidos.push(k)
    }
    persist()
    return respond({ ok: true })
  }),
  http.post(route('/avisos/:id/leer'), async ({ params, request }) => {
    const a = await auth(request)
    if ('err' in a) return a.err
    const id = params.id as string
    const propio = db.avisos.find((x) => x.id === id && x.usuarioId === a.u.id)
    if (propio) propio.leido = true
    else if (!db.avisosLeidos.includes(`${a.u.id}:${id}`)) db.avisosLeidos.push(`${a.u.id}:${id}`)
    persist()
    return respond({ ok: true })
  }),
]
