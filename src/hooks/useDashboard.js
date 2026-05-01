import { useQuery } from '@tanstack/react-query'
import api from '../lib/axios'

export const useDashboardStats = () =>
  useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: async () => {
      const { data } = await api.get('/api/dashboard/stats')
      return data.data
    },
    refetchInterval: 60_000,
    // IMPROVEMENT: Show stale data while revalidating so dashboard doesn't flash to loading
    staleTime: 30_000,
  })
