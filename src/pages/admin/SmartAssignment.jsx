import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { UserCheck, ChevronDown } from 'lucide-react'

export default function SmartAssignment() {
  const [tickets, setTickets] = useState([])
  const [technicians, setTechnicians] = useState([])
  const [skills, setSkills] = useState([]) // technician_skills rows
  const [loading, setLoading] = useState(true)
  const [assigning, setAssigning] = useState({})
  const [selectedTech, setSelectedTech] = useState({}) // ticketId -> techId

  useEffect(() => {
    async function load() {
      const [{ data: t }, { data: techs }, { data: sk }] = await Promise.all([
        supabase
          .from('tickets')
          .select('*, categories(name, base_priority), locations(room_name, floor_number, buildings(building_name)), profiles!tickets_user_id_fkey(full_name)')
          .in('status', ['pending', 'assigned'])
          .order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').eq('role', 'tech'),
        supabase.from('technician_skills').select('*'),
      ])
      setTickets(t || [])
      setTechnicians(techs || [])
      setSkills(sk || [])
      setLoading(false)
    }
    load()
  }, [])

  // Return technicians who have a skill matching the ticket's category
  function eligibleTechs(categoryId) {
    const qualifiedIds = skills.filter(s => s.category_id === categoryId).map(s => s.tech_id)
    return technicians.filter(t => qualifiedIds.includes(t.id))
  }

  async function assign(ticket) {
    const techId = selectedTech[ticket.id]
    if (!techId) return
    setAssigning(a => ({ ...a, [ticket.id]: true }))

    const { error } = await supabase
      .from('tickets')
      .update({ technician_id: techId, status: 'assigned' })
      .eq('id', ticket.id)

    if (!error) {
      // log
      await supabase.from('ticket_logs').insert({
        ticket_id: ticket.id,
        status_change: 'assigned',
        changed_by: (await supabase.auth.getUser()).data.user.id,
      })
      setTickets(ts => ts.map(t => t.id === ticket.id ? { ...t, status: 'assigned', technician_id: techId } : t))
    }
    setAssigning(a => ({ ...a, [ticket.id]: false }))
  }

  return (
    <div>
      <PageHeader
        title="Smart Assignment"
        subtitle="Assign technicians based on matching skill sets."
      />

      {loading ? (
        <div className="text-center py-12 text-sm text-slate-400">Loading…</div>
      ) : tickets.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-400">
          No pending tickets to assign. 🎉
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-left">
                  {['User', 'Category', 'Location', 'Priority', 'Status', 'Assign Technician', ''].map(h => (
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-slate-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map(t => {
                  const eligible = eligibleTechs(t.category_id)
                  const allTechs = technicians
                  const assigned = t.technician_id
                    ? technicians.find(tc => tc.id === t.technician_id)
                    : null

                  return (
                    <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-700">{t.profiles?.full_name || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{t.categories?.name}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">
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
                      <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                      <td className="px-4 py-3 min-w-[200px]">
                        {assigned && t.status === 'assigned' ? (
                          <div className="flex items-center gap-1.5 text-xs text-green-700 bg-green-50 px-2 py-1 rounded-lg w-fit">
                            <UserCheck size={13} />
                            {assigned.full_name}
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <select
                              className="input text-xs py-1.5"
                              value={selectedTech[t.id] || ''}
                              onChange={e => setSelectedTech(s => ({ ...s, [t.id]: e.target.value }))}
                            >
                              <option value="">
                                {eligible.length > 0 ? `${eligible.length} skilled match(es)` : 'No skilled match — all techs'}
                              </option>
                              {eligible.length > 0 ? (
                                <>
                                  <optgroup label="✓ Skilled Match">
                                    {eligible.map(tc => <option key={tc.id} value={tc.id}>{tc.full_name}</option>)}
                                  </optgroup>
                                  {allTechs.filter(tc => !eligible.find(e => e.id === tc.id)).length > 0 && (
                                    <optgroup label="Other Technicians">
                                      {allTechs.filter(tc => !eligible.find(e => e.id === tc.id)).map(tc =>
                                        <option key={tc.id} value={tc.id}>{tc.full_name}</option>
                                      )}
                                    </optgroup>
                                  )}
                                </>
                              ) : (
                                allTechs.map(tc => <option key={tc.id} value={tc.id}>{tc.full_name}</option>)
                              )}
                            </select>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {!(assigned && t.status === 'assigned') && (
                          <button
                            onClick={() => assign(t)}
                            disabled={!selectedTech[t.id] || assigning[t.id]}
                            className="btn-primary py-1.5 text-xs whitespace-nowrap"
                          >
                            {assigning[t.id] ? '…' : 'Assign'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
