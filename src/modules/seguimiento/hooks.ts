import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { seguimientoApi } from './api'
import type { MedicionInput } from './types'

export const useMediciones = (alumnoId?: string) =>
  useQuery({
    queryKey: ['mediciones', alumnoId],
    queryFn: () => seguimientoApi.listar(alumnoId!),
    enabled: !!alumnoId,
  })

function useInvalidar() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['mediciones'] })
    qc.invalidateQueries({ queryKey: ['dashboard'] })
    qc.invalidateQueries({ queryKey: ['comparativo'] })
  }
}

export function useCrearMedicion(alumnoId: string) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (d: MedicionInput) => seguimientoApi.crear(alumnoId, d),
    onSuccess: invalidar,
  })
}

export function useEliminarMedicion() {
  const invalidar = useInvalidar()
  return useMutation({ mutationFn: seguimientoApi.eliminar, onSuccess: invalidar })
}

export function useActualizarMedicion() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<MedicionInput> }) =>
      seguimientoApi.actualizar(id, patch),
    onSuccess: invalidar,
  })
}
