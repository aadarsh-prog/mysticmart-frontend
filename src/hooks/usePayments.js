import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/axios'
import toast from 'react-hot-toast'

// FIX: Added status param so PaymentsPage can filter by SUCCESS/FAILED/etc.
export const usePayments = ({ page = 0, size = 20, status } = {}) =>
  useQuery({
    queryKey: ['payments', { page, size, status }],
    queryFn: async () => {
      const params = new URLSearchParams({ page, size })
      if (status) params.append('status', status)
      const { data } = await api.get(`/api/payments?${params}`)
      return data.data
    },
  })

export const usePaymentByOrder = (orderId) =>
  useQuery({
    queryKey: ['payment', 'order', orderId],
    queryFn: async () => {
      try {
        const { data } = await api.get(`/api/payments/order/${orderId}`)
        return data.data
      } catch (e) {
        if (e.response?.status === 404) return null
        return null
      }
    },
    enabled: !!orderId,
    retry: false,
    staleTime: 0,
  })

export const useInitiatePayment = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: body => api.post('/api/payments/initiate', body).then(r => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['payments'] })
    },
    onError: e => toast.error(e.response?.data?.message || 'Payment initiation failed'),
  })
}

export const useVerifyPayment = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: body => api.post('/api/payments/verify', body).then(r => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['payments'] })
      qc.invalidateQueries({ queryKey: ['invoices'] })
    },
    onError: e => toast.error(e.response?.data?.message || 'Payment verification failed'),
  })
}

export const useReportFailure = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: body => api.post('/api/payments/failure', body).then(r => r.data.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['orders'] }) },
  })
}

export const useRetryPayment = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: orderId => api.post(`/api/payments/${orderId}/retry`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] })
      toast.success('Order reset — you can retry payment now')
    },
    onError: e => toast.error(e.response?.data?.message || 'Retry failed'),
  })
}

export const useRefundPayment = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: id => api.post(`/api/payments/${id}/refund`).then(r => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payments'] })
      qc.invalidateQueries({ queryKey: ['orders'] })
      toast.success('Payment refunded successfully')
    },
    onError: e => toast.error(e.response?.data?.message || 'Refund failed'),
  })
}
