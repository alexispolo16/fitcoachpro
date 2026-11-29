import { api, unwrap } from '@/shared/api/client'
import type { Asistencia, AsistenciaInput, Horario, HorarioInput, Sede, SedeInput } from './types'

export const agendaApi = {
  sedes: () => unwrap<Sede[]>(api.get('/sedes')),
  crearSede: (d: SedeInput) => unwrap<Sede>(api.post('/sedes', d)),
  actualizarSede: (id: string, d: SedeInput) => unwrap<Sede>(api.put(`/sedes/${id}`, d)),
  eliminarSede: (id: string) => unwrap<{ ok: boolean }>(api.delete(`/sedes/${id}`)),

  horarios: (alumnoId?: string) =>
    unwrap<Horario[]>(api.get('/horarios', { params: { alumnoId } })),
  crearHorario: (d: HorarioInput) => unwrap<Horario>(api.post('/horarios', d)),
  actualizarHorario: (id: string, d: HorarioInput) =>
    unwrap<Horario>(api.put(`/horarios/${id}`, d)),
  eliminarHorario: (id: string) => unwrap<{ ok: boolean }>(api.delete(`/horarios/${id}`)),

  asistencias: (p: { desde?: string; hasta?: string; alumnoId?: string } = {}) =>
    unwrap<Asistencia[]>(api.get('/asistencias', { params: p })),
  registrarAsistencia: (d: AsistenciaInput) => unwrap<Asistencia>(api.put('/asistencias', d)),
}
