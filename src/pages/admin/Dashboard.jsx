import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { Ticket, CheckCircle2, Clock, AlertTriangle, TrendingUp } from 'lucide-react'

export default function AdminDashboard() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('tickets')
        .select('*, categories(name, base_priority), locations(room_name, floor_number, buildings(building_name)), profiles!tickets_user_id_fkey(full_name)')
        .order('created_at', { ascending: false })
      setTickets(data || [])
      setLoading(false)
    }
    load()
  }, [])

  const total = tickets.length
  const pending = tickets.filter(t => t.status === 'pending').length
  const inProgress = tickets.filter(t => t.status === 'in-progress' || t.status === 'assigned').length
  const resolved = tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length
  const highPriority = tickets.filter(t => t.categories?.base_priority >= 4 && t.status === 'pending').length

  const recent = tickets.slice(0, 8)

  const categoryCount = tickets.reduce((acc, t) => {
    const name = t.categories?.name || 'Unknown'
    acc[name] = (acc[name] || 0) + 1
    return acc
  }, {})
  const topCategories = Object.entries(categoryCount).sort((a, b) => b[1] - a[1]).slice(0, 5)

  return (
    <div>
      <PageHeader title="Command Center" subtitle="Real-time overview of all facility requests." />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Tickets', value: total, icon: Ticket, color: 'text-primary-600 bg-primary-50' },
          { label: 'Pending', value: pending, icon: Clock, color: 'text-amber-600 bg-amber-50' },
          { label: 'In Progress', value: inProgress, icon: TrendingUp, color: 'text-blue-600 bg-blue-50' },
          { label: 'Resolved', value: resolved, icon: CheckCircle2, color: 'text-green-600 bg-green-50' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
              <Icon size={18} />
            </div>
            <div>
              <p className="text-2xl font-semibold text-slate-900">{value}</p>
              <p className="text-xs text-slate-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Resolution rate */}
        <div className="card p-5">
          <p className="text-xs font-semibold text-slate-500 mb-3 uppercase tracking-wider">Resolution Rate</p>
          <p className="text-3xl font-bold text-slate-900 mb-1">
            {total ? Math.round((resolved / total) * 100) : 0}%
          </p>
          <div className="w-full bg-slate-100 rounded-full h-2 mt-2">
            <div
              className="bg-green-500 h-2 rounded-full transition-all"
              style={{ width: `${total ? (resolved / total) * 100 : 0}%` }}
            />
          </div>
          <p className="text-xs text-slate-400 mt-2">{resolved} of {total} tickets resolved</p>
        </div>

        {/* High priority alert */}
        <div className={`card p-5 ${highPriority > 0 ? 'border-red-200 bg-red-50' : ''}`}>
          <p className="text-xs font-semibold text-slate-500 mb-3 uppercase tracking-wider">High Priority Pending</p>
          <div className="flex items-center gap-2">
            <AlertTriangle size={22} className={highPriority > 0 ? 'text-red-500' : 'text-slate-300'} />
            <p className={`text-3xl font-bold ${highPriority > 0 ? 'text-red-600' : 'text-slate-900'}`}>{highPriority}</p>
          </div>
          <p className="text-xs text-slate-400 mt-2">Unassigned priority 4–5 tickets</p>
        </div>

        {/* Top categories */}
        <div className="card p-5">
          <p className="text-xs font-semibold text-slate-500 mb-3 uppercase tracking-wider">Top Categories</p>
          <div className="space-y-2">
            {topCategories.map(([name, count]) => (
              <div key={name} className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between text-xs mb-0.5">
                    <span className="text-slate-700 truncate">{name}</span>
                    <span className="text-slate-400 ml-2">{count}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div
                      className="bg-primary-400 h-1.5 rounded-full"
                      style={{ width: `${(count / total) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
            {topCategories.length === 0 && <p className="text-xs text-slate-400">No data yet.</p>}
          </div>
        </div>
      </div>

      {/* Recent tickets table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-800">Recent Tickets</h2>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-left">
                  {['Submitted By', 'Category', 'Location', 'Priority', 'Date', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-slate-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-700 font-medium">{t.profiles?.full_name || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{t.categories?.name}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {t.locations?.buildings?.building_name}<br />
                      Floor {t.locations?.floor_number} · {t.locations?.room_name}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${
                        t.categories?.base_priority >= 4 ? 'bg-red-50 text-red-700' :
                        t.categories?.base_priority === 3 ? 'bg-amber-50 text-amber-700' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        P{t.categories?.base_priority || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap text-xs">
                      {new Date(t.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
