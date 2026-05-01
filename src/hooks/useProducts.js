import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/axios'
import toast from 'react-hot-toast'

export const useProducts = ({ search = '', page = 0, size = 20 } = {}) =>
  useQuery({
    queryKey: ['products', { search, page, size }],
    queryFn: async () => {
      const params = new URLSearchParams({ page, size })
      if (search) params.append('search', search)
      const { data } = await api.get(`/api/products?${params}`)
      return data.data
    }
  })

export const useProduct = (id) =>
  useQuery({
    queryKey: ['product', id],
    queryFn: async () => { const { data } = await api.get(`/api/products/${id}`); return data.data },
    enabled: !!id
  })

// IMPROVEMENT: Accept enabled option so AppLayout can gate this call by role
export const useLowStockProducts = ({ enabled = true } = {}) =>
  useQuery({
    queryKey: ['products', 'low-stock'],
    queryFn: async () => { const { data } = await api.get('/api/products/low-stock'); return data.data },
    refetchInterval: 60000,
    enabled,
  })

export const useLowStock = useLowStockProducts

const invalidateProducts = (qc) => qc.invalidateQueries({ queryKey: ['products'] })

export const useCreateProduct = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: body => api.post('/api/products', body).then(r => r.data.data),
    onSuccess: () => { invalidateProducts(qc); toast.success('Product created') },
    onError: e => toast.error(e.response?.data?.message || 'Failed to create product')
  })
}

export const useUpdateProduct = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }) => api.put(`/api/products/${id}`, body).then(r => r.data.data),
    onSuccess: () => { invalidateProducts(qc); toast.success('Product updated') },
    onError: e => toast.error(e.response?.data?.message || 'Failed to update product')
  })
}

export const useAdjustStock = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, quantity, reason }) => api.patch(`/api/products/${id}/stock`, { quantity, reason }).then(r => r.data.data),
    onSuccess: () => { invalidateProducts(qc); toast.success('Stock adjusted') },
    onError: e => toast.error(e.response?.data?.message || 'Stock adjustment failed')
  })
}

export const useDeleteProduct = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: id => api.delete(`/api/products/${id}`),
    onSuccess: () => { invalidateProducts(qc); toast.success('Product deleted') },
    onError: e => toast.error(e.response?.data?.message || 'Delete failed')
  })
}
