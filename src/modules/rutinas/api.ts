import { api, unwrap } from '@/shared/api/client'
import type {
  AsignacionRutina,
  AsignarInput,
  Ejercicio,
  EjercicioInput,
  Rutina,
  RutinaHoy,
  RutinaInput,
  SesionRutina,
} from './types'

export const rutinasApi = {
  ejercicios: (p: { grupo?: string; q?: string } = {}) =>
    unwrap<Ejercicio[]>(api.get('/ejercicios', { params: p })),
  crearEjercicio: (d: EjercicioInput) => unwrap<Ejercicio>(api.post('/ejercicios', d)),
  actualizarEjercicio: (id: string, d: EjercicioInput) =>
    unwrap<Ejercicio>(api.put(`/ejercicios/${id}`, d)),
  eliminarEjercicio: (id: string) => unwrap<{ ok: boolean }>(api.delete(`/ejercicios/${id}`)),

  rutinas: () => unwrap<Rutina[]>(api.get('/rutinas')),
  rutina: (id: string) => unwrap<Rutina>(api.get(`/rutinas/${id}`)),
  crearRutina: (d: RutinaInput) => unwrap<Rutina>(api.post('/rutinas', d)),
  actualizarRutina: (id: string, d: RutinaInput) => unwrap<Rutina>(api.put(`/rutinas/${id}`, d)),
  eliminarRutina: (id: string) => unwrap<{ ok: boolean }>(api.delete(`/rutinas/${id}`)),
  asignar: (id: string, d: AsignarInput) =>
    unwrap<AsignacionRutina[]>(api.post(`/rutinas/${id}/asignar`, d)),
  asignaciones: (alumnoId: string) =>
    unwrap<AsignacionRutina[]>(api.get(`/alumnos/${alumnoId}/asignaciones`)),

  rutinaHoy: (alumnoId: string, fecha: string) =>
    unwrap<RutinaHoy>(api.get(`/alumnos/${alumnoId}/rutina-hoy`, { params: { fecha } })),
  guardarSesion: (alumnoId: string, d: Omit<SesionRutina, 'id' | 'alumnoId'>) =>
    unwrap<SesionRutina>(api.put(`/alumnos/${alumnoId}/sesiones-rutina`, d)),
}
