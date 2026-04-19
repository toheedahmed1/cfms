import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, PlusCircle, ListChecks, MessageSquare,
  ClipboardList, UserCheck, ScrollText, Database,
  Wrench, CheckSquare, LogOut, Building2, X
} from 'lucide-react'

const NAV = {
  user: [
    { to: '/student', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/student/submit', icon: PlusCircle, label: 'New Request' },
    { to: '/student/tickets', icon: ListChecks, label: 'My Tickets' },
    { to: '/student/feedback', icon: MessageSquare, label: 'Feedback' },
  ],
  admin: [
    { to: '/admin', icon: LayoutDashboard, label: 'Command Center', end: true },
    { to: '/admin/assignments', icon: UserCheck, label: 'Smart Assignment' },
    { to: '/admin/audit', icon: ScrollText, label: 'Audit Trail' },
    { to: '/admin/manage', icon: Database, label: 'Manage Data' },
  ],
  tech: [
    { to: '/tech', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/tech/orders', icon: ClipboardList, label: 'Work Orders' },
    { to: '/tech/feedback', icon: MessageSquare, label: 'Feedback' },
  ],
}

const ROLE_LABELS = { user: 'Student / Staff', admin: 'Administrator', tech: 'Technician' }

export default function Sidebar({ open, onClose }) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const links = NAV[profile?.role] || []

  const handleSignOut = async () => { await signOut(); navigate('/login') }

  return (
    <>
      {/* Overlay for mobile */}
      {open && (
        <div
          className="fixed inset-0 bg-black/30 z-20 md:hidden"
          onClick={onClose}
        />
      )}

      <aside className={`
        fixed top-0 left-0 h-full w-60 bg-white border-r border-slate-200 z-30
        flex flex-col transition-transform duration-200
        ${open ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0 md:static md:z-auto
      `}>
        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <Building2 size={16} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-700 text-slate-900 leading-none font-semibold">CFMS</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Campus Facilities</p>
            </div>
          </div>
          <button onClick={onClose} className="md:hidden text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        {/* Role badge */}
        <div className="px-5 py-3 border-b border-slate-100">
          <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider mb-0.5">Signed in as</p>
          <p className="text-xs font-semibold text-slate-700">{profile?.full_name || '—'}</p>
          <span className="badge bg-primary-50 text-primary-700 mt-1">{ROLE_LABELS[profile?.role]}</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {links.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 font-medium'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Sign out */}
        <div className="px-3 py-4 border-t border-slate-100">
          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-600 hover:bg-red-50 hover:text-red-600 w-full transition-colors"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  )
}
