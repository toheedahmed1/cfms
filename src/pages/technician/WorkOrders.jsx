import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { MapPin, Calendar, ArrowRight, CheckCircle2 } from 'lucide-react'

const STATUS_FLOW = {
  assigned: { next: 'in-progress', label: 'Start Work' },
  'in-progress': { next: 'resolved', label: 'Mark Resolved' },
}

export default function WorkOrders() {
  const { profile } = useAuth()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState({})
  const [filter, setFilter] = useState('active')

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('tickets')
        .select('*, categories(name, base_priority), locations(room_name, floor_number, buildings(building_name))')
        .eq('technician_id', profile.id)
        .order('categories(base_priority)', { ascending: false })
      setTickets(data || [])
      setLoading(false)
    }
    if (profile) load()
  }, [profile])

  async function updateStatus(ticket, newStatus) {
    setUpdating(u => ({ ...u, [ticket.id]: true }))
    const { error } = await supabase
      .from('tickets')
      .update({ status: newStatus })
      .eq('id', ticket.id)

    if (!error) {
      await supabase.from('ticket_logs').insert({
        ticket_id: ticket.id,
        status_change: newStatus,
        changed_by: profile.id,
      })
      setTickets(ts => ts.map(t => t.id === ticket.id ? { ...t, status: newStatus } : t))
    }
    setUpdating(u => ({ ...u, [ticket.id]: false }))
  }

  const filtered = tickets.filter(t => {
    if (filter === 'active') return ['assigned', 'in-progress'].includes(t.status)
    if (filter === 'resolved') return ['resolved', 'closed'].includes(t.status)
    return true
  })

  const PRIORITY_COLOR = p =>
    p >= 4 ? 'border-l-red-400 bg-red-50/30' :
    p === 3 ? 'border-l-amber-400 bg-amber-50/30' :
    'border-l-slate-200'

  return (
    <div>
      <PageHeader title="Work Orders" subtitle="Your assigned tasks sorted by priority." />

      {/* Filter tabs */}
      <div className="flex gap-2 mb-4">
        {[
          { key: 'active', label: 'Active' },
          { key: 'resolved', label: 'Resolved' },
          { key: 'all', label: 'All' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
              filter === key ? 'bg-primary-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
            {key === 'active' && (
              <span className="ml-1.5 bg-white/30 text-inherit px-1.5 rounded-full">
                {tickets.filter(t => ['assigned','in-progress'].includes(t.status)).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-sm text-slate-400">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-400">
          {filter === 'active' ? 'No active work orders. Great job! 🎉' : 'Nothing here.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(t => {
            const flow = STATUS_FLOW[t.status]
            const priority = t.categories?.base_priority || 1

            return (
              <div
                key={t.id}
                className={`card border-l-4 ${PRIORITY_COLOR(priority)} overflow-hidden`}
              >
                <div className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-slate-800">{t.categories?.name}</p>
                        <span className={`badge ${
                          priority >= 4 ? 'bg-red-100 text-red-700' :
                          priority === 3 ? 'bg-amber-100 text-amber-700' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          Priority {priority}
                        </span>
                        <StatusBadge status={t.status} />
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin size={11} />
                          {t.locations?.buildings?.building_name} · Floor {t.locations?.floor_number} · {t.locations?.room_name}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar size={11} />
                          {new Date(t.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      {t.description && (
                        <p className="text-xs text-slate-600 mt-2 bg-slate-50 rounded-lg px-3 py-2">
                          {t.description}
                        </p>
                      )}
                    </div>

                    {/* Status toggle */}
                    <div className="shrink-0">
                      {flow ? (
                        <button
                          onClick={() => updateStatus(t, flow.next)}
                          disabled={updating[t.id]}
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                            t.status === 'assigned'
                              ? 'bg-blue-600 hover:bg-blue-700 text-white'
                              : 'bg-green-600 hover:bg-green-700 text-white'
                          }`}
                        >
                          {updating[t.id] ? '…' : (
                            <>
                              {flow.label}
                              <ArrowRight size={12} />
                            </>
                          )}
                        </button>
                      ) : (
                        <div className="flex items-center gap-1 text-xs text-green-600">
                          <CheckCircle2 size={14} />
                          Done
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
