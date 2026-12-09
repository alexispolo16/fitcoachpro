import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { adminApi } from './api'
import type { EstadoEntrenador } from './types'

export const usePlanes = () => useQuery({ queryKey: ['planes'], queryFn: adminApi.planes })
export const useEntrenadores = () =>
  useQuery({ queryKey: ['admin', 'entrenadores'], queryFn: adminApi.entrenadores })
export const useUsoPlan = () => useQuery({ queryKey: ['mi-plan'], queryFn: adminApi.miPlan })

export function useGuardarPlan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: Parameters<typeof adminApi.crearPlan>[0] }) =>
      id ? adminApi.actualizarPlan(id, data) : adminApi.crearPlan(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['planes'] }),
  })
}

export function useCambiarPlan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, planId }: { id: string; planId: string }) =>
      adminApi.cambiarPlan(id, planId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  })
}

export function useCambiarEstado() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, estado }: { id: string; estado: EstadoEntrenador }) =>
      adminApi.cambiarEstado(id, estado),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  })
}

export const useDatosBancarios = () =>
  useQuery({ queryKey: ['datos-bancarios'], queryFn: adminApi.datosBancarios })

export const useReportarPago = () => useMutation({ mutationFn: adminApi.reportarPago })
