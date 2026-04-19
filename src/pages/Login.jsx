import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Building2, Eye, EyeOff } from 'lucide-react'

export default function Login() {
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('signin') // signin | signup
      const [form, setForm] = useState({ email: '', password: '', fullName: '', role: 'user', phone: '' })
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const update = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'signin') {
        const { error } = await signIn(form.email, form.password)
        if (error) { setError(error.message); return }
        navigate('/')
      } else {
        if (!form.fullName.trim()) { setError('Full name is required'); return }
                const { error } = await signUp(form.email, form.password, form.fullName, form.role, form.phone)
        if (error) { setError(error.message); return }
        setMode('signin')
        setError('')
        alert('Account created! Please sign in.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 bg-primary-600 rounded-2xl flex items-center justify-center mb-3 shadow-lg shadow-primary-200">
            <Building2 size={22} className="text-white" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900">Campus Facility Management</h1>
          <p className="text-sm text-slate-500 mt-1">Sign in to your account</p>
        </div>

        <div className="card p-6">
          {/* Tabs */}
          <div className="flex rounded-lg bg-slate-100 p-1 mb-5">
            {['signin', 'signup'].map(m => (
              <button
                key={m}
                onClick={() => { setMode(m); setError('') }}
                className={`flex-1 py-1.5 text-sm rounded-md font-medium transition-all ${
                  mode === m ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'
                }`}
              >
                {m === 'signin' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="label">Full Name</label>
                <input className="input" placeholder="Your full name" value={form.fullName} onChange={update('fullName')} required />
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label className="label">Phone (Optional)</label>
                <input className="input" placeholder="Your phone number" value={form.phone} onChange={update('phone')} />
              </div>
            )}

            <div>
              <label className="label">Email</label>
              <input className="input" type="email" placeholder="you@university.edu" value={form.email} onChange={update('email')} required />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  className="input pr-10"
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={update('password')}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label className="label">Register as</label>
                <select className="input" value={form.role} onChange={update('role')}>
                  <option value="user">Student / Staff</option>
                  <option value="admin">Admin</option>
                  <option value="tech">Technician</option>
                </select>
              </div>
            )}

            {error && (
              <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
              {loading ? 'Please wait…' : mode === 'signin' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-400 mt-4">
          Configure your Supabase credentials in <code className="font-mono bg-slate-100 px-1 rounded">src/lib/supabaseClient.js</code>
        </p>
      </div>
    </div>
  )
}
