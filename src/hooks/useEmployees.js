import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/axios'
import toast from 'react-hot-toast'
export const useEmployees = ({ search = '', page = 0, size = 20 } = {}) =>
  useQuery({
    queryKey: ['employees', { search, page, size }],
    queryFn: async () => {
      const params = new URLSearchParams({ page, size })
      if (search) params.append('search', search)
      const { data } = await api.get(`/api/employees?${params}`)
      return data.data
    }
  })
const inv = qc => qc.invalidateQueries({ queryKey: ['employees'] })
export const useCreateEmployee = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: body => api.post('/api/employees', body).then(r => r.data.data),
    onSuccess: () => { inv(qc); toast.success('Employee created') },
    onError: e => toast.error(e.response?.data?.message || 'Failed to create employee')
  })
}
export const useUpdateEmployee = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }) => api.put(`/api/employees/${id}`, body).then(r => r.data.data),
    onSuccess: () => { inv(qc); toast.success('Employee updated') },
    onError: e => toast.error(e.response?.data?.message || 'Update failed')
  })
}
export const useUpdateEmployeeRole = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, role }) => api.patch(`/api/employees/${id}/role`, { role }),
    onSuccess: () => { inv(qc); toast.success('Role updated') },
    onError: e => toast.error(e.response?.data?.message || 'Role update failed')
  })
}
export const useDeleteEmployee = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: id => api.delete(`/api/employees/${id}`),
    onSuccess: () => { inv(qc); toast.success('Employee deleted') },
    onError: e => toast.error(e.response?.data?.message || 'Delete failed')
  })
}
export const useDeactivateUser = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: userId => api.delete(`/api/employees/users/${userId}`),
    onSuccess: () => { inv(qc); toast.success('User deactivated') }
  })
}
export const useActivateUser = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: userId => api.patch(`/api/employees/users/${userId}/activate`),
    onSuccess: () => { inv(qc); toast.success('User activated') }
  })
}