import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { rutinasApi } from './api'
import type { AsignarInput, EjercicioInput, RutinaInput, SesionRutina } from './types'

export const useEjercicios = (p: { grupo?: string; q?: string } = {}) =>
  useQuery({ queryKey: ['ejercicios', p], queryFn: () => rutinasApi.ejercicios(p) })

export function useGuardarEjercicio() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: EjercicioInput }) =>
      id ? rutinasApi.actualizarEjercicio(id, data) : rutinasApi.crearEjercicio(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ejercicios'] }),
  })
}

export function useEliminarEjercicio() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: rutinasApi.eliminarEjercicio,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ejercicios'] }),
  })
}

export const useRutinas = () => useQuery({ queryKey: ['rutinas'], queryFn: rutinasApi.rutinas })
export const useRutina = (id?: string) =>
  useQuery({ queryKey: ['rutina', id], queryFn: () => rutinasApi.rutina(id!), enabled: !!id })

export function useGuardarRutina(id?: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (d: RutinaInput) =>
      id ? rutinasApi.actualizarRutina(id, d) : rutinasApi.crearRutina(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rutinas'] })
      qc.invalidateQueries({ queryKey: ['rutina'] })
    },
  })
}

export function useEliminarRutina() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: rutinasApi.eliminarRutina,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rutinas'] }),
  })
}

export function useAsignarRutina(rutinaId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (d: AsignarInput) => rutinasApi.asignar(rutinaId, d),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['asignaciones'] }),
  })
}

export const useAsignaciones = (alumnoId?: string) =>
  useQuery({
    queryKey: ['asignaciones', alumnoId],
    queryFn: () => rutinasApi.asignaciones(alumnoId!),
    enabled: !!alumnoId,
  })

export const useRutinaHoy = (alumnoId: string | undefined, fecha: string) =>
  useQuery({
    queryKey: ['rutina-hoy', alumnoId, fecha],
    queryFn: () => rutinasApi.rutinaHoy(alumnoId!, fecha),
    enabled: !!alumnoId,
  })

export function useGuardarSesion(alumnoId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (d: Omit<SesionRutina, 'id' | 'alumnoId'>) => rutinasApi.guardarSesion(alumnoId, d),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rutina-hoy'] }),
  })
}
