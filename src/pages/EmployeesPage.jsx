import { useState } from 'react'
import { motion } from 'framer-motion'
import { Users, Plus, Edit, Trash2, UserX, UserCheck, Shield } from 'lucide-react'
import { useEmployees, useCreateEmployee, useUpdateEmployee, useUpdateEmployeeRole, useDeleteEmployee, useDeactivateUser, useActivateUser } from '../hooks/useEmployees'
import { useAuth } from '../context/AuthContext'
import { useForm } from 'react-hook-form'
import { useDebounce } from '../hooks/useDebounce'
import PageHeader from '../components/ui/PageHeader'
import SearchInput from '../components/ui/SearchInput'
import RoleBadge from '../components/ui/RoleBadge'
import Pagination from '../components/ui/Pagination'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import LoadingPage from '../components/ui/LoadingPage'
import FormField from '../components/ui/FormField'

export default function EmployeesPage() {
  const { hasRole, user: currentUser } = useAuth()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState(null)
  const [roleModal, setRoleModal] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [togglingUser, setTogglingUser] = useState(null)

  const debouncedSearch = useDebounce(search, 300)
  const { data, isLoading } = useEmployees({ search: debouncedSearch, page, size: 20 })

  const create = useCreateEmployee()
  const update = useUpdateEmployee()
  const updateRole = useUpdateEmployeeRole()
  const del = useDeleteEmployee()
  const deactivate = useDeactivateUser()
  const activate = useActivateUser()

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm()
  const { register: rr, handleSubmit: hr, setValue: setRoleVal, watch: watchRole } = useForm({ defaultValues: { role: 'STAFF' } })

  const openEdit = (e) => {
    setEditing(e)
    setShowAdd(true)
    setValue('fullName', e.fullName)
    setValue('phone', e.phone || '')
    setValue('department', e.department || '')
    setValue('address', e.address || '')
  }

  const closeModal = () => { setShowAdd(false); setEditing(null); reset() }

  const onSubmit = async (data) => {
    try {
      if (editing) await update.mutateAsync({ id: editing.id, ...data })
      else await create.mutateAsync(data)
      closeModal()
    } catch {}
  }

  const handleToggleActive = async (e) => {
    // BUG FIX: No confirmation before deactivating a user. Now shows confirm dialog.
    setTogglingUser(e)
  }

  const confirmToggle = async () => {
    try {
      if (togglingUser.active) await deactivate.mutateAsync(togglingUser.userId)
      else await activate.mutateAsync(togglingUser.userId)
    } finally {
      setTogglingUser(null)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Employees"
        subtitle={`${data?.totalElements || 0} staff members`}
        action={hasRole('ADMIN') && (
          <button onClick={() => { setEditing(null); reset(); setShowAdd(true) }} className="btn-primary">
            <Plus size={16} /> Add Employee
          </button>
        )}
      />
      <div className="glass rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/5">
          <SearchInput value={search} onChange={s => { setSearch(s); setPage(0) }} placeholder="Search by name or department..." className="max-w-sm" />
        </div>
        {isLoading ? <div className="p-8"><LoadingPage /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-slate-500 bg-white/3">
                  {['Employee', 'Role', 'Department', 'Phone', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data?.content?.map(e => (
                  <motion.tr key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b border-white/5 hover:bg-white/3">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {e.fullName?.charAt(0)?.toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-slate-200">
                            {e.fullName}
                            {/* IMPROVEMENT: Show "(you)" next to the current user */}
                            {e.email === currentUser?.email && <span className="ml-1.5 text-xs text-blue-400">(you)</span>}
                          </div>
                          <div className="text-xs text-slate-500">{e.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><RoleBadge role={e.role} /></td>
                    <td className="px-4 py-3 text-slate-400">{e.department || '—'}</td>
                    <td className="px-4 py-3 text-slate-400">{e.phone || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <div className={`w-2 h-2 rounded-full ${e.active ? 'bg-emerald-500' : 'bg-slate-600'}`} />
                        <span className={`text-xs font-medium ${e.active ? 'text-emerald-400' : 'text-slate-500'}`}>
                          {e.active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(e)} className="p-1.5 rounded-lg hover:bg-blue-500/20 text-slate-500 hover:text-blue-400" title="Edit">
                          <Edit size={14} />
                        </button>
                        {hasRole('ADMIN') && (
                          <>
                            <button onClick={() => { setRoleVal('role', e.role); setRoleModal(e) }}
                              className="p-1.5 rounded-lg hover:bg-purple-500/20 text-slate-500 hover:text-purple-400" title="Change role">
                              <Shield size={14} />
                            </button>
                            {/* BUG FIX: Don't allow deactivating yourself */}
                            {e.email !== currentUser?.email && (
                              <button onClick={() => handleToggleActive(e)}
                                className="p-1.5 rounded-lg hover:bg-amber-500/20 text-slate-500 hover:text-amber-400"
                                title={e.active ? 'Deactivate' : 'Activate'}>
                                {e.active ? <UserX size={14} /> : <UserCheck size={14} />}
                              </button>
                            )}
                            {/* BUG FIX: Don't allow deleting yourself */}
                            {e.email !== currentUser?.email && (
                              <button onClick={() => setDeleting(e)}
                                className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400" title="Delete">
                                <Trash2 size={14} />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
            {!data?.content?.length && (
              <EmptyState icon={Users} title="No employees found" message="Add your first team member." />
            )}
          </div>
        )}
        {data?.totalPages > 1 && (
          <div className="p-4 border-t border-white/5">
            <Pagination page={page} totalPages={data.totalPages} totalElements={data.totalElements} size={20} onChange={setPage} />
          </div>
        )}
      </div>

      {/* Add / Edit Employee Modal */}
      <Modal open={showAdd} onClose={closeModal} title={editing ? 'Edit Employee' : 'Add Employee'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
          <FormField label="Full Name" required error={errors.fullName?.message} className="col-span-2">
            <input {...register('fullName', { required: 'Required' })} className="input" />
          </FormField>
          {!editing && (
            <>
              <FormField label="Email" required error={errors.email?.message}>
                <input {...register('email', { required: 'Required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email' } })} type="email" className="input" />
              </FormField>
              <FormField label="Password" required error={errors.password?.message}>
                <input {...register('password', { required: 'Required', minLength: { value: 6, message: 'Min 6 chars' } })} type="password" className="input" />
              </FormField>
              <FormField label="Role">
                <select {...register('role')} className="input">
                  <option value="STAFF">Cashier / Staff</option>
                  <option value="MANAGER">Manager</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </FormField>
            </>
          )}
          <FormField label="Department">
            <input {...register('department')} className="input" placeholder="Sales / Cashier" />
          </FormField>
          <FormField label="Phone">
            <input {...register('phone')} className="input" placeholder="10-digit number" />
          </FormField>
          <FormField label="Address" className="col-span-2">
            <input {...register('address')} className="input" />
          </FormField>
          <div className="col-span-2 flex justify-end gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={create.isPending || update.isPending} className="btn-primary">
              {editing ? 'Update Employee' : 'Create Employee'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Role Change Modal */}
      <Modal open={!!roleModal} onClose={() => setRoleModal(null)} title="Change Role" size="sm">
        {roleModal && (
          <form onSubmit={hr(async d => {
            try { await updateRole.mutateAsync({ id: roleModal.id, role: d.role }); setRoleModal(null) } catch {}
          })} className="space-y-4">
            <div className="text-sm text-slate-400">
              Change role for <strong className="text-white">{roleModal.fullName}</strong>
            </div>
            <select {...rr('role')} className="input">
              <option value="STAFF" className="bg-slate-800">Cashier / Staff</option>
              <option value="MANAGER" className="bg-slate-800">Manager</option>
              <option value="ADMIN" className="bg-slate-800">Admin</option>
            </select>
            {watchRole('role') === 'ADMIN' && (
              <div className="text-xs text-amber-400 bg-amber-500/10 rounded-lg p-3 border border-amber-500/20">
                ⚠️ Admin role grants full system access including employee management and all financial data.
              </div>
            )}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setRoleModal(null)} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button type="submit" disabled={updateRole.isPending} className="btn-primary flex-1 justify-center">
                {updateRole.isPending ? 'Saving...' : 'Update Role'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Toggle Active Confirmation */}
      <ConfirmDialog
        open={!!togglingUser}
        title={togglingUser?.active ? 'Deactivate User' : 'Activate User'}
        message={togglingUser?.active
          ? `Deactivate ${togglingUser?.fullName}? They won't be able to log in.`
          : `Reactivate ${togglingUser?.fullName}? They'll regain access.`}
        confirmLabel={togglingUser?.active ? 'Deactivate' : 'Activate'}
        danger={togglingUser?.active}
        onConfirm={confirmToggle}
        onCancel={() => setTogglingUser(null)}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleting}
        title="Delete Employee"
        message={`Permanently delete ${deleting?.fullName}? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={async () => { await del.mutateAsync(deleting.id); setDeleting(null) }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
