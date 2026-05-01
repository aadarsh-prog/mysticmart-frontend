import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/axios'
import toast from 'react-hot-toast'

export const useOrders = ({ status, page = 0, size = 20, search = '' } = {}) =>
  useQuery({
    queryKey: ['orders', { status, page, size, search }],
    queryFn: async () => {
      const params = new URLSearchParams({ page, size })
      if (status) params.append('status', status)
      if (search) params.append('search', search)
      const { data } = await api.get(`/api/orders?${params}`)
      return data.data
    },
  })

export const useOrder = (id) =>
  useQuery({
    queryKey: ['order', id],
    queryFn: async () => {
      const { data } = await api.get(`/api/orders/${id}`)
      return data.data
    },
    enabled: !!id,
    // IMPROVEMENT: Keep order detail fresh — stale immediately so refetch always hits server
    staleTime: 0,
  })

const invalidateOrders = (qc) => qc.invalidateQueries({ queryKey: ['orders'] })

export const useCreateOrder = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: body => api.post('/api/orders', body).then(r => r.data.data),
    onSuccess: () => {
      invalidateOrders(qc)
      // BUG FIX: "Order created" toast was shown here, but the user is immediately
      // redirected to OrderDetailPage which is the confirmation. Removed redundant toast.
    },
    onError: e => toast.error(e.response?.data?.message || 'Failed to create order'),
  })
}

export const useUpdateOrder = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }) => api.put(`/api/orders/${id}`, body).then(r => r.data.data),
    onSuccess: () => { invalidateOrders(qc); toast.success('Order updated') },
    onError: e => toast.error(e.response?.data?.message || 'Failed to update order'),
  })
}

export const useCancelOrder = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: id => api.patch(`/api/orders/${id}/cancel`),
    onSuccess: () => { invalidateOrders(qc); toast.success('Order cancelled') },
    onError: e => toast.error(e.response?.data?.message || 'Cancel failed'),
  })
}
