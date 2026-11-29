import { useQuery } from '@tanstack/react-query'
import { reportesApi } from './api'

export const useDashboard = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: reportesApi.dashboard })

export const useComparativo = (p: { alumnoId?: string; desde: string; hasta: string }) =>
  useQuery({
    queryKey: ['comparativo', p],
    queryFn: () =>
      reportesApi.comparativo({ alumnoId: p.alumnoId!, desde: p.desde, hasta: p.hasta }),
    enabled: !!p.alumnoId && !!p.desde && !!p.hasta && p.desde <= p.hasta,
  })
