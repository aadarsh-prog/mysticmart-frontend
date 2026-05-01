import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AppLayout } from './components/layout/AppLayout'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { useAuth } from './context/AuthContext'
import LoginPage from './pages/LoginPage'
import AdminDashboard from './pages/dashboards/AdminDashboard'
import ManagerDashboard from './pages/dashboards/ManagerDashboard'
import CashierDashboard from './pages/dashboards/CashierDashboard'
import NewOrderPage from './pages/NewOrderPage'
import OrdersPage from './pages/OrdersPage'
import OrderDetailPage from './pages/OrderDetailPage'
import InventoryPage from './pages/InventoryPage'
import PaymentsPage from './pages/PaymentsPage'
import InvoicesPage from './pages/InvoicesPage'
import InvoiceDetailPage from './pages/InvoiceDetailPage'
import EmployeesPage from './pages/EmployeesPage'
import ProfilePage from './pages/ProfilePage'
import AnalyticsPage from './pages/AnalyticsPage'

// BUG FIX: DashboardRouter was defined outside AuthProvider, so useAuth() would fail.
// It must live inside the router element tree which is inside <AuthProvider>.
// Moved it here but it will be rendered inside AuthProvider via RouterProvider.
function DashboardRouter() {
  const { user } = useAuth()
  if (user?.role === 'ADMIN') return <AdminDashboard />
  if (user?.role === 'MANAGER') return <ManagerDashboard />
  return <CashierDashboard />
}

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  {
    element: <ProtectedRoute><AppLayout /></ProtectedRoute>,
    children: [
      { path: '/dashboard', element: <DashboardRouter /> },
      { path: '/pos', element: <NewOrderPage /> },
      // BUG FIX: /orders/:id was behind MANAGER ProtectedRoute but OrderDetailPage is
      // used by cashiers too (after creating an order). Fixed to be accessible to all roles.
      { path: '/orders', element: <ProtectedRoute requiredRole="MANAGER"><OrdersPage /></ProtectedRoute> },
      { path: '/orders/:id', element: <OrderDetailPage /> },
      { path: '/inventory', element: <ProtectedRoute requiredRole="MANAGER"><InventoryPage /></ProtectedRoute> },
      { path: '/payments', element: <ProtectedRoute requiredRole="MANAGER"><PaymentsPage /></ProtectedRoute> },
      { path: '/invoices', element: <ProtectedRoute requiredRole="MANAGER"><InvoicesPage /></ProtectedRoute> },
      { path: '/invoices/:id', element: <InvoiceDetailPage /> },
      { path: '/analytics', element: <ProtectedRoute requiredRole="MANAGER"><AnalyticsPage /></ProtectedRoute> },
      { path: '/employees', element: <ProtectedRoute requiredRole="ADMIN"><EmployeesPage /></ProtectedRoute> },
      { path: '/profile', element: <ProfilePage /> },
    ]
  }
])

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}
