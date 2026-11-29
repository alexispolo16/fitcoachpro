import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cardioApi } from './api'
import type { CardioInput } from './types'

export const useCardio = (alumnoId?: string) =>
  useQuery({
    queryKey: ['cardio', alumnoId],
    queryFn: () => cardioApi.listar(alumnoId!),
    enabled: !!alumnoId,
  })

function useInvalidar() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['cardio'] })
    qc.invalidateQueries({ queryKey: ['comparativo'] })
  }
}
export function useCrearCardio(alumnoId: string) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (d: CardioInput) => cardioApi.crear(alumnoId, d),
    onSuccess: invalidar,
  })
}
export function useEliminarCardio() {
  const invalidar = useInvalidar()
  return useMutation({ mutationFn: cardioApi.eliminar, onSuccess: invalidar })
}
