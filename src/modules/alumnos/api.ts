import { api, unwrap } from '@/shared/api/client'
import type { Alumno, AlumnoInput, FiltrosAlumnos } from './types'

export const alumnosApi = {
  listar: (f: FiltrosAlumnos = {}) => unwrap<Alumno[]>(api.get('/alumnos', { params: f })),
  obtener: (id: string) => unwrap<Alumno>(api.get(`/alumnos/${id}`)),
  crear: (d: AlumnoInput) => unwrap<Alumno>(api.post('/alumnos', d)),
  actualizar: (id: string, d: AlumnoInput) => unwrap<Alumno>(api.put(`/alumnos/${id}`, d)),
  cambiarEstado: (id: string, activo: boolean) =>
    unwrap<Alumno>(api.patch(`/alumnos/${id}/estado`, { activo })),
  emailDisponible: (email: string, excluirId?: string) =>
    unwrap<{ disponible: boolean }>(
      api.get('/alumnos/email-disponible', { params: { email, excluirId } }),
    ),
  invitar: (id: string) =>
    unwrap<{ enlace: string; enviadoA: string }>(api.post(`/alumnos/${id}/invitar`)),
}
