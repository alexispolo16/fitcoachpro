import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dietasApi } from './api'
import type { PlanInput } from './types'

export const useDietas = (alumnoId?: string) =>
  useQuery({
    queryKey: ['dietas', alumnoId],
    queryFn: () => dietasApi.listar(alumnoId!),
    enabled: !!alumnoId,
  })

export function useCrearVersionDieta(alumnoId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (d: PlanInput) => dietasApi.crearVersion(alumnoId, d),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dietas'] }),
  })
}
