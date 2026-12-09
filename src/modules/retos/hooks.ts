import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { retosApi } from './api'
import type { RetoInput } from './types'

export const useRetos = (alumnoId?: string) =>
  useQuery({ queryKey: ['retos', alumnoId ?? 'todos'], queryFn: () => retosApi.listar(alumnoId) })
export const useInsignias = (alumnoId?: string) =>
  useQuery({
    queryKey: ['insignias', alumnoId ?? 'todos'],
    queryFn: () => retosApi.insignias(alumnoId),
  })

function useInvalidar() {
  const qc = useQueryClient()
  return () => {
    for (const k of ['retos', 'insignias', 'dashboard', 'comparativo', 'avisos'])
      qc.invalidateQueries({ queryKey: [k] })
  }
}

export function useCrearReto() {
  const invalidar = useInvalidar()
  return useMutation({ mutationFn: (d: RetoInput) => retosApi.crear(d), onSuccess: invalidar })
}
export function useProgresoReto() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, valor }: { id: string; valor: number }) => retosApi.progreso(id, valor),
    onSuccess: invalidar,
  })
}
export function useEliminarReto() {
  const invalidar = useInvalidar()
  return useMutation({ mutationFn: retosApi.eliminar, onSuccess: invalidar })
}
