import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { alumnosApi } from './api'
import type { AlumnoInput, FiltrosAlumnos } from './types'

export const useAlumnos = (f: FiltrosAlumnos = {}) =>
  useQuery({
    queryKey: ['alumnos', f],
    queryFn: () => alumnosApi.listar(f),
    placeholderData: keepPreviousData,
  })

export const useAlumno = (id?: string) =>
  useQuery({ queryKey: ['alumno', id], queryFn: () => alumnosApi.obtener(id!), enabled: !!id })

export function useGuardarAlumno(id?: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (d: AlumnoInput) => (id ? alumnosApi.actualizar(id, d) : alumnosApi.crear(d)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alumnos'] })
      qc.invalidateQueries({ queryKey: ['alumno'] })
      qc.invalidateQueries({ queryKey: ['mi-plan'] })
    },
  })
}

export function useCambiarEstadoAlumno() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
      alumnosApi.cambiarEstado(id, activo),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alumnos'] })
      qc.invalidateQueries({ queryKey: ['alumno'] })
      qc.invalidateQueries({ queryKey: ['mi-plan'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useInvitarAlumno() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => alumnosApi.invitar(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alumnos'] }),
  })
}
