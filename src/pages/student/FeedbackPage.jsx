import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/PageHeader'
import { Star, CheckCircle2 } from 'lucide-react'

export default function FeedbackPage() {
  const { profile } = useAuth()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [feedbackMap, setFeedbackMap] = useState({}) // ticketId -> feedback
  const [form, setForm] = useState({}) // ticketId -> { rating, comments }
  const [saving, setSaving] = useState({})

  useEffect(() => {
    async function load() {
      const { data: resolved } = await supabase
        .from('tickets')
        .select('*, categories(name), locations(room_name, buildings(building_name))')
        .eq('user_id', profile.id)
        .in('status', ['resolved', 'closed'])
        .order('created_at', { ascending: false })

      const { data: feedbacks } = await supabase
        .from('feedback')
        .select('*')
        .in('ticket_id', (resolved || []).map(t => t.id))

      const fmap = {}
      ;(feedbacks || []).forEach(f => { fmap[f.ticket_id] = f })
      setTickets(resolved || [])
      setFeedbackMap(fmap)
      setLoading(false)
    }
    if (profile) load()
  }, [profile])

  const setRating = (ticketId, rating) =>
    setForm(f => ({ ...f, [ticketId]: { ...f[ticketId], rating } }))

  const setComments = (ticketId, comments) =>
    setForm(f => ({ ...f, [ticketId]: { ...f[ticketId], comments } }))

  const submitFeedback = async (ticketId) => {
    const { rating, comments } = form[ticketId] || {}
    if (!rating) return alert('Please select a rating.')
    setSaving(s => ({ ...s, [ticketId]: true }))
    const { data, error } = await supabase.from('feedback').insert({
      ticket_id: ticketId,
      rating,
      comments: comments || '',
    }).select().single()
    if (!error) setFeedbackMap(m => ({ ...m, [ticketId]: data }))
    setSaving(s => ({ ...s, [ticketId]: false }))
  }

  return (
    <div>
      <PageHeader title="Feedback" subtitle="Rate resolved tickets to help us improve." />

      {loading ? (
        <div className="text-center py-12 text-sm text-slate-400">Loading…</div>
      ) : tickets.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-400">
          No resolved tickets yet. Once your requests are resolved, you can leave feedback here.
        </div>
      ) : (
        <div className="space-y-4">
          {tickets.map(t => {
            const existing = feedbackMap[t.id]
            const current = form[t.id] || {}
            return (
              <div key={t.id} className="card p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{t.categories?.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {t.locations?.buildings?.building_name} · {t.locations?.room_name} ·{' '}
                      {new Date(t.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {existing && (
                    <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                      <CheckCircle2 size={12} /> Feedback submitted
                    </span>
                  )}
                </div>

                {existing ? (
                  <div className="bg-slate-50 rounded-lg p-3">
                    <div className="flex gap-0.5 mb-1">
                      {[1,2,3,4,5].map(n => (
                        <Star key={n} size={15} fill={n <= existing.rating ? '#f59e0b' : 'none'} className={n <= existing.rating ? 'text-amber-400' : 'text-slate-300'} />
                      ))}
                    </div>
                    {existing.comments && <p className="text-xs text-slate-600">{existing.comments}</p>}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-slate-500 mb-1.5">Your rating</p>
                      <div className="flex gap-1">
                        {[1,2,3,4,5].map(n => (
                          <button key={n} onClick={() => setRating(t.id, n)}>
                            <Star
                              size={22}
                              fill={n <= (current.rating || 0) ? '#f59e0b' : 'none'}
                              className={`transition-colors ${n <= (current.rating || 0) ? 'text-amber-400' : 'text-slate-300 hover:text-amber-300'}`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="label">Comments (optional)</label>
                      <textarea
                        className="input resize-none min-h-[70px]"
                        placeholder="Anything else you'd like to share?"
                        value={current.comments || ''}
                        onChange={e => setComments(t.id, e.target.value)}
                      />
                    </div>
                    <button
                      onClick={() => submitFeedback(t.id)}
                      disabled={saving[t.id]}
                      className="btn-primary"
                    >
                      {saving[t.id] ? 'Saving…' : 'Submit Feedback'}
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
