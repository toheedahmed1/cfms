import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { PlusCircle, Ticket, CheckCircle2, Clock } from 'lucide-react'

export default function StudentDashboard() {
  const { profile } = useAuth()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('tickets')
        .select('*, categories(name), locations(room_name, floor_number, buildings(building_name))')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(10)
      setTickets(data || [])
      setLoading(false)
    }
    if (profile) load()
  }, [profile])

  const stats = {
    total: tickets.length,
    pending: tickets.filter(t => ['pending','assigned','in-progress'].includes(t.status)).length,
    resolved: tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length,
  }

  return (
    <div>
      <PageHeader
        title={`Hello, ${profile?.full_name?.split(' ')[0]} 👋`}
        subtitle="Here's an overview of your facility requests."
        action={
          <Link to="/student/submit" className="btn-primary flex items-center gap-2">
            <PlusCircle size={15} />
            New Request
          </Link>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Requests', value: stats.total, icon: Ticket, color: 'text-primary-600 bg-primary-50' },
          { label: 'In Progress', value: stats.pending, icon: Clock, color: 'text-amber-600 bg-amber-50' },
          { label: 'Resolved', value: stats.resolved, icon: CheckCircle2, color: 'text-green-600 bg-green-50' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-4 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
              <Icon size={17} />
            </div>
            <div>
              <p className="text-xl font-semibold text-slate-900">{value}</p>
              <p className="text-xs text-slate-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Recent tickets */}
      <div className="card">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">Recent Requests</h2>
          <Link to="/student/tickets" className="text-xs text-primary-600 hover:underline">View all</Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading…</div>
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-500">No requests yet.</p>
            <Link to="/student/submit" className="btn-primary mt-3 inline-flex items-center gap-2">
              <PlusCircle size={14} /> Submit First Request
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {tickets.map(t => (
              <div key={t.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{t.categories?.name || '—'}</p>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">
                    {t.locations?.buildings?.building_name} · {t.locations?.room_name} · {new Date(t.created_at).toLocaleDateString()}
                  </p>
                </div>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
