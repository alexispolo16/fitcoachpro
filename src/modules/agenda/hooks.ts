import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { agendaApi } from './api'
import type { AsistenciaInput, HorarioInput, SedeInput } from './types'

export const useSedes = () => useQuery({ queryKey: ['sedes'], queryFn: agendaApi.sedes })

export function useGuardarSede() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: SedeInput }) =>
      id ? agendaApi.actualizarSede(id, data) : agendaApi.crearSede(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sedes'] }),
  })
}

export function useEliminarSede() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: agendaApi.eliminarSede,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sedes'] }),
  })
}

export const useHorarios = (alumnoId?: string) =>
  useQuery({
    queryKey: ['horarios', alumnoId ?? 'todos'],
    queryFn: () => agendaApi.horarios(alumnoId),
  })

export function useGuardarHorario() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: HorarioInput }) =>
      id ? agendaApi.actualizarHorario(id, data) : agendaApi.crearHorario(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['horarios'] }),
  })
}

export function useEliminarHorario() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: agendaApi.eliminarHorario,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['horarios'] })
      qc.invalidateQueries({ queryKey: ['asistencias'] })
    },
  })
}

export const useAsistencias = (p: { desde?: string; hasta?: string; alumnoId?: string } = {}) =>
  useQuery({ queryKey: ['asistencias', p], queryFn: () => agendaApi.asistencias(p) })

export function useRegistrarAsistencia() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (d: AsistenciaInput) => agendaApi.registrarAsistencia(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['asistencias'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
