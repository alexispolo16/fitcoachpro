import { http } from 'msw'
import type { Comparativo, DashboardData, PeriodoStats } from '@/modules/reportes/types'
import { CAMPOS_MEDIDA } from '@/modules/seguimiento/types'
import { porcentajeAsistencia } from '@/shared/utils/health'
import {
  addDays,
  diaSemana,
  diffDays,
  hoyISO,
  inicioSemana,
  nombreDia,
  parseISO,
} from '@/shared/utils/format'
import { db } from '../db'
import { alumnoPropio, auth, fail, myAlumnoIds, myAlumnos, respond, route } from './helpers'

function stats(alumnoId: string, desde: string, hasta: string): PeriodoStats {
  const enRango = <T extends { fecha: string }>(l: T[]) =>
    l.filter((x) => x.fecha >= desde && x.fecha <= hasta)
  const meds = enRango(db.mediciones.filter((m) => m.alumnoId === alumnoId)).sort((a, b) =>
    b.fecha.localeCompare(a.fecha),
  )
  const ult = meds[0]
  const cardio = enRango(db.cardio.filter((c) => c.alumnoId === alumnoId))
  const retos = db.retos.filter(
    (r) => r.alumnoId === alumnoId && r.fechaLimite >= desde && r.fechaLimite <= hasta,
  )
  return {
    desde,
    hasta,
    pesoKg: ult?.pesoKg ?? null,
    grasaPct: ult?.grasaPct ?? null,
    medidas: Object.fromEntries(CAMPOS_MEDIDA.map((c) => [c.key, ult?.[c.key] ?? null])),
    asistenciaPct: porcentajeAsistencia(
      enRango(db.asistencias.filter((a) => a.alumnoId === alumnoId)).map((a) => a.estado),
    ),
    cardioSesiones: cardio.length,
    cardioKm: Math.round(cardio.reduce((s, c) => s + c.distanciaKm, 0) * 10) / 10,
    cardioMin: cardio.reduce((s, c) => s + c.duracionMin, 0),
    retosCumplidos: retos.filter((r) => r.valorActual >= r.valorMeta).length,
    retosTotal: retos.length,
  }
}

export const reportesHandlers = [
  http.get(route('/reportes/dashboard'), async ({ request }) => {
    const a = await auth(request, ['ENTRENADOR'])
    if ('err' in a) return a.err
    const { u } = a
    const hoy = hoyISO()
    const alumnos = myAlumnos(u)
    const activos = alumnos.filter((a) => a.activo)
    const ids = myAlumnoIds(u)
    const lunes = inicioSemana(hoy)
    const semana = db.asistencias.filter(
      (a) => ids.has(a.alumnoId) && a.fecha >= lunes && a.fecha <= addDays(lunes, 6),
    )
    const asistenciaSemanal = [1, 2, 3, 4, 5].map((d) => {
      const fecha = addDays(lunes, d - 1)
      const del = semana.filter((a) => a.fecha === fecha)
      return {
        dia: nombreDia(d).slice(0, 3),
        asistio: del.filter((a) => a.estado === 'asistio').length,
        falto: del.filter((a) => a.estado === 'falto').length,
      }
    })
    const sinMedicion30d = activos.filter((a) => {
      const ult = db.mediciones
        .filter((m) => m.alumnoId === a.id)
        .sort((x, y) => y.fecha.localeCompare(x.fecha))[0]
      return !ult || diffDays(hoy, ult.fecha) > 30
    })
    const retosPorCumplir = db.retos
      .filter(
        (r) =>
          ids.has(r.alumnoId) &&
          r.valorActual < r.valorMeta &&
          r.fechaLimite >= hoy &&
          diffDays(r.fechaLimite, hoy) <= 14,
      )
      .map((r) => ({
        ...r,
        alumnoNombre: db.alumnos.find((a) => a.id === r.alumnoId)?.nombre ?? '',
      }))
      .sort((a, b) => a.fechaLimite.localeCompare(b.fechaLimite))
    const sesionesHoy = db.horarios
      .filter((h) => ids.has(h.alumnoId) && h.dia === diaSemana(hoy))
      .sort((a, b) => a.hora.localeCompare(b.hora))
      .slice(0, 3)
      .map((h) => ({
        id: h.id,
        hora: h.hora,
        duracionMin: h.duracionMin,
        alumnoNombre: db.alumnos.find((a) => a.id === h.alumnoId)?.nombre ?? '',
        sedeNombre: db.sedes.find((s) => s.id === h.sedeId)?.nombre ?? '',
      }))
    const desdeFaltas = addDays(hoy, -14)
    const alumnosConFaltas = activos
      .map((a) => ({
        id: a.id,
        nombre: a.nombre,
        faltas: db.asistencias.filter(
          (x) =>
            x.alumnoId === a.id && x.estado === 'falto' && x.fecha >= desdeFaltas && x.fecha <= hoy,
        ).length,
      }))
      .filter((a) => a.faltas >= 2)
      .sort((a, b) => b.faltas - a.faltas)
      .slice(0, 3)
    const data: DashboardData = {
      alumnosActivos: activos.length,
      asistenciaSemanal,
      asistenciaSemanalPct: porcentajeAsistencia(semana.map((a) => a.estado)),
      sinMedicion30d,
      retosPorCumplir,
      sesionesHoy,
      alumnosConFaltas,
    }
    return respond(data)
  }),

  http.get(route('/reportes/comparativo'), async ({ request }) => {
    const au = await auth(request, ['ENTRENADOR'])
    if ('err' in au) return au.err
    const sp = new URL(request.url).searchParams
    const alumno = alumnoPropio(au.u, sp.get('alumnoId') ?? undefined)
    if (!alumno) return fail(404, 'El alumno no existe.')
    const desde = sp.get('desde')!
    const hasta = sp.get('hasta')!
    const dias = diffDays(hasta, desde) + 1
    const prevHasta = addDays(desde, -1)
    const prevDesde = addDays(prevHasta, -(dias - 1))
    parseISO(desde)
    const data: Comparativo = {
      alumno,
      actual: stats(alumno.id, desde, hasta),
      anterior: stats(alumno.id, prevDesde, prevHasta),
    }
    return respond(data)
  }),
]
