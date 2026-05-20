import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { Eye, EyeSlash } from '@phosphor-icons/react'
import { useAuthStore } from '../store/authStore'
import toast from 'react-hot-toast'

const Logo = () => (
  <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
    <rect width="32" height="32" rx="4" fill="#1c1a17"/>
    <path d="M9 6h14v22l-7-5-7 5V6z" fill="#f5f0e8"/>
    <rect x="12" y="10" width="8" height="1" rx="0.5" fill="#c45e1a" opacity="0.7"/>
    <rect x="12" y="13" width="6" height="1" rx="0.5" fill="#c45e1a" opacity="0.4"/>
  </svg>
)

export default function AuthPage() {
  const [searchParams] = useSearchParams()
  const [mode, setMode] = useState(searchParams.get('mode') === 'keeper' ? 'keeper-signup' : 'signin')
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [form, setForm] = useState({ email:'', password:'', fullName:'' })
  const { signIn, signUp } = useAuthStore()
  const navigate = useNavigate()
  const set = (k,v) => setForm(f => ({...f,[k]:v}))

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true)
    try {
      if (mode === 'signin') {
        await signIn({ email: form.email, password: form.password })
        toast.success('Welcome back.'); navigate('/')
      } else {
        const role = mode === 'keeper-signup' ? 'keeper' : 'patron'
        await signUp({ email: form.email, password: form.password, fullName: form.fullName, role })
        toast.success('Account created! Check your email.')
        navigate(role === 'keeper' ? '/keeper/onboarding' : '/')
      }
    } catch (err) { toast.error(err.message) }
    finally { setLoading(false) }
  }

  const TABS = [{ m:'signin',l:'Sign in' },{ m:'signup',l:'Reader' },{ m:'keeper-signup',l:'Keeper' }]

  return (
    <div className="min-h-screen bg-parchment-100 flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-ink-800 flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          {Array.from({length:30}).map((_,i) => <div key={i} className="absolute left-0 right-0 border-t border-ink-700" style={{top:`${(i+1)*36}px`}} />)}
        </div>
        <div className="relative"><Link to="/" className="flex items-center gap-3"><div className="w-9 h-9"><Logo /></div><span className="font-serif text-xl text-parchment-100">Bookshelf</span></Link></div>
        <div className="relative">
          <blockquote className="font-serif text-3xl text-parchment-200 leading-snug mb-6 italic text-balance">"A reader lives a thousand lives before he dies."</blockquote>
          <p className="font-mono text-xs text-parchment-500 uppercase tracking-widest">— George R.R. Martin</p>
        </div>
        <div className="relative"><p className="text-xs font-sans text-parchment-500">The library network — buy, rent, download.</p></div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex items-center gap-2"><div className="w-8 h-8"><Logo /></div><span className="font-serif text-xl text-ink-800">Bookshelf</span></div>
          <div className="flex border border-parchment-300 rounded-sm mb-8 overflow-hidden">
            {TABS.map(({ m, l }) => (
              <button key={m} onClick={() => setMode(m)}
                className={`flex-1 py-2.5 text-sm font-sans font-medium transition-colors ${mode===m ? 'bg-ink-800 text-parchment-100' : 'text-ink-500 hover:bg-parchment-200'}`}>{l}</button>
            ))}
          </div>
          <div className="mb-6">
            <h1 className="font-serif text-2xl text-ink-800 mb-1">
              {mode==='signin' ? 'Welcome back' : mode==='keeper-signup' ? 'Open your library' : 'Start reading'}
            </h1>
            <p className="font-sans text-sm text-ink-400">
              {mode==='signin' ? 'Sign in to your Bookshelf account.' : mode==='keeper-signup' ? 'List your books, reach more readers.' : 'Create an account to rent, buy, and download books.'}
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode !== 'signin' && (
              <div>
                <label className="input-label">Full name</label>
                <input type="text" required value={form.fullName} onChange={e=>set('fullName',e.target.value)} className="input-field" placeholder="Ada Okonkwo" />
              </div>
            )}
            <div>
              <label className="input-label">Email address</label>
              <input type="email" required value={form.email} onChange={e=>set('email',e.target.value)} className="input-field" placeholder="ada@example.com" />
            </div>
            <div>
              <label className="input-label">Password</label>
              <div className="relative">
                <input type={showPw?'text':'password'} required value={form.password} onChange={e=>set('password',e.target.value)} className="input-field pr-10" placeholder="At least 8 characters" minLength={8} />
                <button type="button" onClick={() => setShowPw(v=>!v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600">
                  {showPw ? <EyeSlash size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>
            {mode==='keeper-signup' && (
              <div className="bg-parchment-200 border border-parchment-300 rounded-sm p-3">
                <p className="text-xs font-sans text-ink-500 leading-relaxed">After signup you'll set up your shop profile before listing books.</p>
              </div>
            )}
            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3 mt-2">
              {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-parchment-400 border-t-transparent rounded-full animate-spin"/>Processing…</span>
                : mode==='signin' ? 'Sign in' : mode==='keeper-signup' ? 'Create keeper account' : 'Create account'}
            </button>
          </form>
          {mode==='signin' && <p className="mt-6 text-center text-sm font-sans text-ink-400">No account? <button onClick={()=>setMode('signup')} className="text-sienna-600 hover:underline">Sign up free</button></p>}
        </div>
      </div>
    </div>
  )
}
