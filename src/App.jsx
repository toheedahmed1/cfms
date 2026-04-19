import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Layout from './components/Layout'

// Student/Staff
import StudentDashboard from './pages/student/Dashboard'
import SubmitTicket from './pages/student/SubmitTicket'
import MyTickets from './pages/student/MyTickets'
import FeedbackPage from './pages/student/FeedbackPage'

// Admin
import AdminDashboard from './pages/admin/Dashboard'
import SmartAssignment from './pages/admin/SmartAssignment'
import AuditTrail from './pages/admin/AuditTrail'
import ManageData from './pages/admin/ManageData'

// Technician
import TechDashboard from './pages/technician/Dashboard'
import WorkOrders from './pages/technician/WorkOrders'
import TechnicianFeedback from './pages/technician/Feedback'

function PrivateRoute({ children, roles }) {
  const { session, profile, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center h-screen text-slate-500 text-sm">Loading…</div>
  if (!session) return <Navigate to="/login" replace />
  if (roles && profile && !roles.includes(profile.role)) return <Navigate to="/" replace />
  return children
}

function RoleRedirect() {
  const { profile, loading } = useAuth()
  if (loading) return null
  if (!profile) return <Navigate to="/login" replace />
  if (profile.role === 'admin') return <Navigate to="/admin" replace />
  if (profile.role === 'tech') return <Navigate to="/tech" replace />
  return <Navigate to="/student" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<RoleRedirect />} />

      {/* Student/Staff */}
      <Route path="/student" element={<PrivateRoute roles={['user']}><Layout /></PrivateRoute>}>
        <Route index element={<StudentDashboard />} />
        <Route path="submit" element={<SubmitTicket />} />
        <Route path="tickets" element={<MyTickets />} />
        <Route path="feedback" element={<FeedbackPage />} />
      </Route>

      {/* Admin */}
      <Route path="/admin" element={<PrivateRoute roles={['admin']}><Layout /></PrivateRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="assignments" element={<SmartAssignment />} />
        <Route path="audit" element={<AuditTrail />} />
        <Route path="manage" element={<ManageData />} />
      </Route>

      {/* Technician */}
      <Route path="/tech" element={<PrivateRoute roles={['tech']}><Layout /></PrivateRoute>}>
        <Route index element={<TechDashboard />} />
        <Route path="orders" element={<WorkOrders />} />
        <Route path="feedback" element={<TechnicianFeedback />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
