import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { avisosApi } from './api'

const KEY = ['avisos'] as const

/** Avisos y recordatorios del usuario; se refrescan solos cada 30 s. */
export const useAvisos = () =>
  useQuery({ queryKey: KEY, queryFn: avisosApi.listar, refetchInterval: 30_000 })

export function useLeerAviso() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: avisosApi.leer,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useLeerTodos() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: avisosApi.leerTodos,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
