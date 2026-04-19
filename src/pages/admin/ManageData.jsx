import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import PageHeader from '../../components/PageHeader'
import { Plus, Trash2, Building2, Tag, MapPin, Wrench } from 'lucide-react'

function Section({ title, icon: Icon, children }) {
  return (
    <div className="card">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
        <Icon size={16} className="text-primary-600" />
        <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

export default function ManageData() {
  const [categories, setCategories] = useState([])
  const [buildings, setBuildings] = useState([])
  const [locations, setLocations] = useState([])
  const [techs, setTechs] = useState([])
  const [skills, setSkills] = useState([])

  const [newCat, setNewCat] = useState({ name: '', base_priority: 3 })
  const [newBldg, setNewBldg] = useState('')
  const [newLoc, setNewLoc] = useState({ building_id: '', floor_number: '', room_name: '' })
  const [newSkill, setNewSkill] = useState({ tech_id: '', category_id: '' })

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    const [c, b, l, t, s] = await Promise.all([
      supabase.from('categories').select('*').order('name'),
      supabase.from('buildings').select('*').order('building_name'),
      supabase.from('locations').select('*, buildings(building_name)').order('room_name'),
      supabase.from('profiles').select('*').eq('role', 'tech').order('full_name'),
      supabase.from('technician_skills').select('*, profiles(full_name), categories(name)'),
    ])
    setCategories(c.data || [])
    setBuildings(b.data || [])
    setLocations(l.data || [])
    setTechs(t.data || [])
    setSkills(s.data || [])
  }

  async function addCategory() {
    if (!newCat.name.trim()) return
    await supabase.from('categories').insert({ name: newCat.name, base_priority: Number(newCat.base_priority) })
    setNewCat({ name: '', base_priority: 3 })
    loadAll()
  }

  async function addBuilding() {
    if (!newBldg.trim()) return
    await supabase.from('buildings').insert({ building_name: newBldg })
    setNewBldg('')
    loadAll()
  }

  async function addLocation() {
    if (!newLoc.building_id || !newLoc.floor_number || !newLoc.room_name.trim()) return
    await supabase.from('locations').insert({ ...newLoc, floor_number: Number(newLoc.floor_number) })
    setNewLoc({ building_id: '', floor_number: '', room_name: '' })
    loadAll()
  }

  async function addSkill() {
    if (!newSkill.tech_id || !newSkill.category_id) return
    await supabase.from('technician_skills').insert(newSkill)
    setNewSkill({ tech_id: '', category_id: '' })
    loadAll()
  }

  async function del(table, id) {
    await supabase.from(table).delete().eq('id', id)
    loadAll()
  }

  const ItemRow = ({ label, onDelete }) => (
    <div className="flex items-center justify-between py-1.5 px-3 rounded-lg hover:bg-slate-50 group">
      <span className="text-sm text-slate-700">{label}</span>
      <button onClick={onDelete} className="text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100">
        <Trash2 size={13} />
      </button>
    </div>
  )

  return (
    <div>
      <PageHeader title="Manage Data" subtitle="Manage categories, buildings, locations, and technician skills." />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Categories */}
        <Section title="Issue Categories" icon={Tag}>
          <div className="flex gap-2 mb-3">
            <input className="input flex-1 text-sm" placeholder="Category name" value={newCat.name} onChange={e => setNewCat(n => ({ ...n, name: e.target.value }))} />
            <select className="input w-24 text-sm" value={newCat.base_priority} onChange={e => setNewCat(n => ({ ...n, base_priority: e.target.value }))}>
              {[1,2,3,4,5].map(n => <option key={n} value={n}>P{n}</option>)}
            </select>
            <button onClick={addCategory} className="btn-primary flex items-center gap-1"><Plus size={14} /></button>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-0.5">
            {categories.map(c => (
              <ItemRow key={c.id} label={`${c.name} (P${c.base_priority})`} onDelete={() => del('categories', c.id)} />
            ))}
          </div>
        </Section>

        {/* Buildings */}
        <Section title="Buildings" icon={Building2}>
          <div className="flex gap-2 mb-3">
            <input className="input flex-1 text-sm" placeholder="Building name" value={newBldg} onChange={e => setNewBldg(e.target.value)} />
            <button onClick={addBuilding} className="btn-primary flex items-center gap-1"><Plus size={14} /></button>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-0.5">
            {buildings.map(b => (
              <ItemRow key={b.id} label={b.building_name} onDelete={() => del('buildings', b.id)} />
            ))}
          </div>
        </Section>

        {/* Locations */}
        <Section title="Rooms / Locations" icon={MapPin}>
          <div className="grid grid-cols-3 gap-2 mb-3">
            <select className="input text-sm col-span-1" value={newLoc.building_id} onChange={e => setNewLoc(n => ({ ...n, building_id: e.target.value }))}>
              <option value="">Building</option>
              {buildings.map(b => <option key={b.id} value={b.id}>{b.building_name}</option>)}
            </select>
            <input className="input text-sm" type="number" placeholder="Floor" value={newLoc.floor_number} onChange={e => setNewLoc(n => ({ ...n, floor_number: e.target.value }))} />
            <input className="input text-sm" placeholder="Room name" value={newLoc.room_name} onChange={e => setNewLoc(n => ({ ...n, room_name: e.target.value }))} />
          </div>
          <button onClick={addLocation} className="btn-primary flex items-center gap-1 mb-3"><Plus size={14} /> Add Location</button>
          <div className="max-h-48 overflow-y-auto space-y-0.5">
            {locations.map(l => (
              <ItemRow key={l.id} label={`${l.buildings?.building_name} · Floor ${l.floor_number} · ${l.room_name}`} onDelete={() => del('locations', l.id)} />
            ))}
          </div>
        </Section>

        {/* Technician Skills */}
        <Section title="Technician Skills" icon={Wrench}>
          <div className="flex gap-2 mb-3">
            <select className="input flex-1 text-sm" value={newSkill.tech_id} onChange={e => setNewSkill(n => ({ ...n, tech_id: e.target.value }))}>
              <option value="">Select Technician</option>
              {techs.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
            </select>
            <select className="input flex-1 text-sm" value={newSkill.category_id} onChange={e => setNewSkill(n => ({ ...n, category_id: e.target.value }))}>
              <option value="">Select Category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button onClick={addSkill} className="btn-primary flex items-center gap-1"><Plus size={14} /></button>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-0.5">
            {skills.map(s => (
              <ItemRow key={s.id} label={`${s.profiles?.full_name} → ${s.categories?.name}`} onDelete={() => del('technician_skills', s.id)} />
            ))}
          </div>
        </Section>
      </div>
    </div>
  )
}
