import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { ClipboardList, CheckCircle2, Clock, Wrench } from 'lucide-react'

export default function TechDashboard() {
  const { profile } = useAuth()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('tickets')
        .select('*, categories(name, base_priority), locations(room_name, floor_number, buildings(building_name))')
        .eq('technician_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(5)
      setTickets(data || [])
      setLoading(false)
    }
    if (profile) load()
  }, [profile])

  const active = tickets.filter(t => ['assigned', 'in-progress'].includes(t.status)).length
  const resolved = tickets.filter(t => t.status === 'resolved').length
  const total = tickets.length

  return (
    <div>
      <PageHeader
        title={`Hello, ${profile?.full_name?.split(' ')[0]} 🔧`}
        subtitle="Your assigned work orders."
        action={
          <Link to="/tech/orders" className="btn-primary flex items-center gap-2">
            <ClipboardList size={15} />
            All Work Orders
          </Link>
        }
      />

      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Assigned', value: total, icon: ClipboardList, color: 'text-primary-600 bg-primary-50' },
          { label: 'Active', value: active, icon: Wrench, color: 'text-amber-600 bg-amber-50' },
          { label: 'Resolved', value: resolved, icon: CheckCircle2, color: 'text-green-600 bg-green-50' },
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

      <div className="card">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">Recent Work Orders</h2>
          <Link to="/tech/orders" className="text-xs text-primary-600 hover:underline">View all</Link>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading…</div>
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">No work orders assigned yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {tickets.map(t => (
              <div key={t.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-slate-800">{t.categories?.name}</p>
                    <span className={`badge text-xs ${
                      t.categories?.base_priority >= 4 ? 'bg-red-50 text-red-700' :
                      t.categories?.base_priority === 3 ? 'bg-amber-50 text-amber-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>P{t.categories?.base_priority}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {t.locations?.buildings?.building_name} · Floor {t.locations?.floor_number} · {t.locations?.room_name}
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
