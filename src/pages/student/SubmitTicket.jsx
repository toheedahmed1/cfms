import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import PageHeader from '../../components/PageHeader'
import { CheckCircle2, ChevronRight, ChevronLeft } from 'lucide-react'

const STEPS = ['Category & Location', 'Details', 'Review']

export default function SubmitTicket() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [categories, setCategories] = useState([])
  const [buildings, setBuildings] = useState([])
  const [locations, setLocations] = useState([])
  const [filteredLocs, setFilteredLocs] = useState([])
  const [selectedBuilding, setSelectedBuilding] = useState('')
  const [form, setForm] = useState({ category_id: '', location_id: '', room_detail: '', description: '' })
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    supabase.from('categories').select('*').then(({ data, error }) => {
      if (error) console.error('Categories error:', error)
      setCategories(data || [])
    })
    supabase.from('buildings').select('*').then(({ data, error }) => {
      if (error) console.error('Buildings error:', error)
      setBuildings(data || [])
    })
    supabase.from('locations').select('*, buildings(building_name)').then(({ data, error }) => {
      if (error) console.error('Locations error:', error)
      setLocations(data || [])
    })
  }, [])

  useEffect(() => {
    if (selectedBuilding) {
      setFilteredLocs(locations.filter(l => String(l.building_id) === selectedBuilding))
      setForm(f => ({ ...f, location_id: '' }))
    }
  }, [selectedBuilding, locations])

  const update = k => e => setForm(f => ({ ...f, [k]: e.target.value }))
  const cat = categories.find(c => c.id === form.category_id)
  const loc = locations.find(l => l.id === form.location_id)
  const bld = buildings.find(b => b.id === selectedBuilding)

  const canNext = () => {
    if (step === 0) return form.category_id && form.location_id
    if (step === 1) return form.description.trim().length > 10
    return true
  }

  const submit = async () => {
    setLoading(true)
    const submitData = {
      user_id: profile.id,
      category_id: form.category_id,
      location_id: form.location_id,
      room_detail: form.room_detail,
      description: form.description,
      status: 'pending',
    }
    console.log('Submitting ticket:', submitData)
    const { error } = await supabase.from('tickets').insert(submitData)
    if (error) console.error('Submit error:', error)
    setLoading(false)
    if (!error) setDone(true)
  }

  if (done) return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mb-4">
        <CheckCircle2 size={28} className="text-green-600" />
      </div>
      <h2 className="text-lg font-semibold text-slate-800">Request Submitted!</h2>
      <p className="text-sm text-slate-500 mt-1">Our team will review and assign it shortly.</p>
      <div className="flex gap-3 mt-5">
        <button onClick={() => { setDone(false); setStep(0); setForm({ category_id: '', location_id: '', room_detail: '', description: '' }); setSelectedBuilding('') }} className="btn-secondary">Submit Another</button>
        <button onClick={() => navigate('/student/tickets')} className="btn-primary">View My Tickets</button>
      </div>
    </div>
  )

  return (
    <div>
      <PageHeader title="Submit a Request" subtitle="Describe the facility issue you're facing." />

      {/* Stepper */}
      <div className="flex items-center gap-2 mb-6">
        {STEPS.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold transition-colors ${
              i < step ? 'bg-primary-600 text-white' : i === step ? 'bg-primary-100 text-primary-700 border-2 border-primary-400' : 'bg-slate-100 text-slate-400'
            }`}>
              {i < step ? <CheckCircle2 size={13} /> : i + 1}
            </div>
            <span className={`text-xs ${i === step ? 'text-primary-700 font-medium' : 'text-slate-400'}`}>{s}</span>
            {i < STEPS.length - 1 && <div className="w-8 h-px bg-slate-200" />}
          </div>
        ))}
      </div>

      <div className="card p-6 max-w-xl">
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <label className="label">Category *</label>
              <select className="input" value={form.category_id} onChange={update('category_id')}>
                <option value="">Select a category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name} (Priority {c.base_priority})</option>)}
              </select>
            </div>
            <div>
              <label className="label">Building *</label>
              <select className="input" value={selectedBuilding} onChange={e => setSelectedBuilding(e.target.value)}>
                <option value="">Select a building</option>
                {buildings.map(b => <option key={b.id} value={b.id}>{b.building_name}</option>)}
              </select>
            </div>
            {selectedBuilding && (
              <div>
                <label className="label">Room / Location *</label>
                <select className="input" value={form.location_id} onChange={update('location_id')}>
                  <option value="">Select a location</option>
                  {filteredLocs.map(l => <option key={l.id} value={l.id}>Floor {l.floor_number} – {l.room_name}</option>)}
                </select>
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="label">Room Detail (optional)</label>
              <input className="input" placeholder="e.g. Near the fire exit, under the window" value={form.room_detail} onChange={update('room_detail')} />
            </div>
            <div>
              <label className="label">Description *</label>
              <textarea
                className="input min-h-[120px] resize-none"
                placeholder="Describe the issue in detail. What happened? Since when?"
                value={form.description}
                onChange={update('description')}
              />
              <p className="text-xs text-slate-400 mt-1">{form.description.length} characters (min 10)</p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Review your request</h3>
            {[
              { label: 'Category', value: cat?.name },
              { label: 'Building', value: bld?.building_name },
              { label: 'Location', value: loc ? `Floor ${loc.floor_number} – ${loc.room_name}` : '—' },
              { label: 'Room Detail', value: form.room_detail || '—' },
              { label: 'Description', value: form.description },
            ].map(({ label, value }) => (
              <div key={label} className="flex gap-3 text-sm">
                <span className="w-28 text-slate-400 shrink-0">{label}</span>
                <span className="text-slate-800 font-medium">{value}</span>
              </div>
            ))}
          </div>
        )}

        {/* Nav buttons */}
        <div className="flex justify-between mt-6">
          <button onClick={() => setStep(s => s - 1)} disabled={step === 0} className="btn-secondary flex items-center gap-1">
            <ChevronLeft size={15} /> Back
          </button>
          {step < 2 ? (
            <button onClick={() => setStep(s => s + 1)} disabled={!canNext()} className="btn-primary flex items-center gap-1">
              Next <ChevronRight size={15} />
            </button>
          ) : (
            <button onClick={submit} disabled={loading} className="btn-primary">
              {loading ? 'Submitting…' : 'Submit Request'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
