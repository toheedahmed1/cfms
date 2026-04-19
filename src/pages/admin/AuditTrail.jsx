import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { Search, ChevronDown, ChevronRight, Clock } from 'lucide-react'

export default function AuditTrail() {
  const [tickets, setTickets] = useState([])
  const [logs, setLogs] = useState({}) // ticketId -> logs[]
  const [expanded, setExpanded] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadingLog, setLoadingLog] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('tickets')
        .select('*, categories(name), locations(room_name, buildings(building_name)), profiles!tickets_user_id_fkey(full_name)')
        .order('created_at', { ascending: false })
      setTickets(data || [])
      setLoading(false)
    }
    load()
  }, [])

  async function toggleExpand(ticketId) {
    if (expanded === ticketId) { setExpanded(null); return }
    setExpanded(ticketId)
    if (logs[ticketId]) return
    setLoadingLog(true)
    const { data } = await supabase
      .from('ticket_logs')
      .select('*, profiles(full_name)')
      .eq('ticket_id', ticketId)
      .order('timestamp', { ascending: true })
    setLogs(l => ({ ...l, [ticketId]: data || [] }))
    setLoadingLog(false)
  }

  const filtered = tickets.filter(t => {
    if (!search) return true
    return (
      t.profiles?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      t.categories?.name?.toLowerCase().includes(search.toLowerCase()) ||
      t.id.toLowerCase().includes(search.toLowerCase())
    )
  })

  return (
    <div>
      <PageHeader title="Audit Trail" subtitle="Track the full history of any ticket." />

      <div className="relative mb-4">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className="input pl-8"
          placeholder="Search by user, category, or ticket ID…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">No tickets found.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map(t => (
              <div key={t.id}>
                <button
                  className="w-full px-5 py-4 flex items-center gap-4 hover:bg-slate-50 transition-colors text-left"
                  onClick={() => toggleExpand(t.id)}
                >
                  <div className="text-slate-400">
                    {expanded === t.id ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                  </div>
                  <div className="flex-1 min-w-0 grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                    <div>
                      <p className="font-medium text-slate-800 truncate">{t.profiles?.full_name || '—'}</p>
                      <p className="text-xs text-slate-400">{t.categories?.name}</p>
                    </div>
                    <div className="hidden md:block">
                      <p className="text-slate-600 truncate">{t.locations?.buildings?.building_name}</p>
                      <p className="text-xs text-slate-400">{t.locations?.room_name}</p>
                    </div>
                    <div className="hidden md:block">
                      <p className="text-xs text-slate-400">{new Date(t.created_at).toLocaleString()}</p>
                    </div>
                    <div>
                      <StatusBadge status={t.status} />
                    </div>
                  </div>
                </button>

                {expanded === t.id && (
                  <div className="bg-slate-50 px-12 py-4 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                      Activity Timeline
                    </p>
                    {loadingLog && !logs[t.id] ? (
                      <p className="text-xs text-slate-400">Loading logs…</p>
                    ) : (logs[t.id] || []).length === 0 ? (
                      <p className="text-xs text-slate-400">No activity logged yet.</p>
                    ) : (
                      <div className="relative pl-4 space-y-3 before:absolute before:left-0 before:top-1 before:bottom-1 before:w-px before:bg-slate-200">
                        {/* Created event */}
                        <div className="flex items-start gap-3 relative">
                          <div className="w-2 h-2 rounded-full bg-primary-400 absolute -left-[17px] top-1.5 ring-2 ring-white" />
                          <div>
                            <p className="text-xs font-medium text-slate-700">Ticket Created</p>
                            <p className="text-xs text-slate-400">{new Date(t.created_at).toLocaleString()}</p>
                          </div>
                        </div>
                        {(logs[t.id] || []).map(log => (
                          <div key={log.id} className="flex items-start gap-3 relative">
                            <div className="w-2 h-2 rounded-full bg-slate-400 absolute -left-[17px] top-1.5 ring-2 ring-white" />
                            <div>
                              <p className="text-xs font-medium text-slate-700">
                                Status changed to <span className="capitalize">{log.status_change}</span>
                              </p>
                              <p className="text-xs text-slate-400">
                                by {log.profiles?.full_name || 'System'} · {new Date(log.timestamp).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="mt-3 pt-3 border-t border-slate-200">
                      <p className="text-xs text-slate-400 font-mono">Ticket ID: {t.id}</p>
                      {t.description && <p className="text-xs text-slate-600 mt-1">"{t.description}"</p>}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
