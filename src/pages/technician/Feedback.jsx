import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/PageHeader'
import { Star, AlertCircle } from 'lucide-react'

export default function TechnicianFeedback() {
  const { profile } = useAuth()
  const [feedback, setFeedback] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile?.id) return

    const fetchFeedback = async () => {
      // First get all tickets assigned to this technician
      const { data: tickets, error: ticketError } = await supabase
        .from('tickets')
        .select('id')
        .eq('technician_id', profile.id)

      if (ticketError) {
        console.error('Tickets error:', ticketError)
        setLoading(false)
        return
      }

      if (!tickets || tickets.length === 0) {
        setFeedback([])
        setLoading(false)
        return
      }

      const ticketIds = tickets.map(t => t.id)

      // Get feedback for those tickets
      const { data, error } = await supabase
        .from('feedback')
        .select(`
          id,
          rating,
          comments,
          ticket_id,
          tickets(
            id,
            description,
            status,
            created_at,
            user_id
          )
        `)
        .in('ticket_id', ticketIds)

      if (error) {
        console.error('Feedback error:', error)
      } else {
        // Fetch user names separately
        const userIds = [...new Set(data?.map(f => f.tickets?.user_id).filter(Boolean) || [])]
        if (userIds.length > 0) {
          const { data: users } = await supabase
            .from('profiles')
            .select('id, full_name')
            .in('id', userIds)
          
          const userMap = Object.fromEntries(users?.map(u => [u.id, u.full_name]) || [])
          const enrichedData = data?.map(f => ({
            ...f,
            tickets: {
              ...f.tickets,
              user_name: userMap[f.tickets.user_id]
            }
          })) || []
          setFeedback(enrichedData)
        } else {
          setFeedback(data || [])
        }
      }
      setLoading(false)
    }

    fetchFeedback()
  }, [profile])

  const renderStars = (rating) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map(i => (
          <Star
            key={i}
            size={16}
            className={i <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300'}
          />
        ))}
      </div>
    )
  }

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      assigned: 'bg-blue-100 text-blue-800',
      'in-progress': 'bg-purple-100 text-purple-800',
      resolved: 'bg-green-100 text-green-800',
      closed: 'bg-slate-100 text-slate-800',
    }
    return colors[status] || 'bg-slate-100 text-slate-800'
  }

  if (loading) {
    return <div className="text-center py-10">Loading feedback...</div>
  }

  return (
    <div>
      <PageHeader
        title="Work Feedback"
        subtitle="See feedback from students and staff on completed work"
      />

      {feedback.length === 0 ? (
        <div className="card p-10 text-center">
          <AlertCircle size={48} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500">No feedback yet on your completed work.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {feedback.map(item => (
            <div key={item.id} className="card p-6">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="text-sm font-medium text-slate-600">
                    From: <span className="text-slate-800">{item.tickets.user_name || 'User'}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Ticket #{item.ticket_id?.slice(0, 8).toUpperCase()}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(item.tickets.status)}`}>
                  {item.tickets.status}
                </span>
              </div>

              <div className="mb-4">
                <p className="text-sm text-slate-700 mb-2"><strong>Issue:</strong> {item.tickets.description}</p>
                <p className="text-xs text-slate-500">
                  Submitted: {new Date(item.tickets.created_at).toLocaleDateString()}
                </p>
              </div>

              <div className="border-t pt-3">
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-sm font-medium text-slate-700">Rating:</p>
                  {renderStars(item.rating)}
                </div>
                {item.comments && (
                  <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded">
                    <strong>Comment:</strong> {item.comments}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
