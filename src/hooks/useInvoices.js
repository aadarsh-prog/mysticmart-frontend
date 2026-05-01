import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/axios'
import toast from 'react-hot-toast'

export const useInvoices = ({ search = '', page = 0, size = 20 } = {}) =>
  useQuery({
    queryKey: ['invoices', { search, page, size }],
    queryFn: async () => {
      const params = new URLSearchParams({ page, size })
      if (search) params.append('search', search)
      const { data } = await api.get(`/api/invoices?${params}`)
      return data.data
    }
  })

export const useInvoice = (id) =>
  useQuery({
    queryKey: ['invoice', id],
    queryFn: async () => { const { data } = await api.get(`/api/invoices/${id}`); return data.data },
    enabled: !!id
  })

export const useInvoiceByOrder = (orderId) =>
  useQuery({
    queryKey: ['invoice', 'order', orderId],
    queryFn: async () => {
      try {
        const { data } = await api.get(`/api/invoices/order/${orderId}`)
        return data.data
      } catch (e) {
        // BUG FIX: 404 means invoice not yet generated (order not paid yet) — return null, don't throw
        if (e.response?.status === 404) return null
        throw e
      }
    },
    enabled: !!orderId,
    retry: false,
    // IMPROVEMENT: Don't show stale invoice data — refetch when order detail mounts
    staleTime: 0,
  })

export const useResendInvoiceEmail = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: id => api.post(`/api/invoices/${id}/email`),
    onSuccess: () => toast.success('Invoice email sent'),
    onError: () => toast.error('Failed to send email')
  })
}
