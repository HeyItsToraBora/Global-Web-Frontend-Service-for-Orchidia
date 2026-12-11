import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { useSession } from './lib/auth'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import Settings from './pages/Settings'
import Staff from './pages/Staff'
import Units from './pages/Units'
import UnitDetail from './pages/UnitDetail'
import Residents from './pages/Residents'

const PORTAL_ROLES = ['super_admin', 'admin', 'accountant']

function Protected() {
  const session = useSession()
  if (!session || !PORTAL_ROLES.includes(session.user.role)) return <Navigate to="/login" replace />
  return <Layout />
}

export default function App() {
  const session = useSession()
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Protected />}>
          <Route index element={<Dashboard />} />
          <Route path="units" element={<Units />} />
          <Route path="units/:id" element={<UnitDetail />} />
          <Route path="residents" element={<Residents />} />
          <Route path="settings" element={<Settings />} />
          {session?.user.role === 'super_admin' && <Route path="staff" element={<Staff />} />}
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
