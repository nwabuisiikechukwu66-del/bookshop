// KeeperOnboarding.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Buildings, MapPin, CheckCircle, Upload } from '@phosphor-icons/react'
import { supabase, uploadFile, getPublicUrl } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

const STEPS = ['Shop Details', 'Location & Contact', 'Branding', 'Done']

export function KeeperOnboarding() {
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [logoFile, setLogoFile] = useState(null)
  const [logoPreview, setLogoPreview] = useState(null)
  const [form, setForm] = useState({ shop_name:'', tagline:'', bio:'', location:'', address:'', phone:'', email:'', website:'', instagram:'' })
  const { user, fetchProfile } = useAuthStore()
  const navigate = useNavigate()
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleFinish = async () => {
    if (!form.shop_name.trim()) { toast.error('Shop name is required'); return }
    setLoading(true)
    try {
      let logo_url = null
      if (logoFile) {
        const ext = logoFile.name.split('.').pop()
        const path = `logos/${user.id}.${ext}`
        await uploadFile('keeper-assets', path, logoFile)
        logo_url = getPublicUrl('keeper-assets', path)
      }
      const { error } = await supabase.from('keeper_profiles').insert({ user_id: user.id, ...form, logo_url, email: form.email || user.email })
      if (error) throw error
      await supabase.from('profiles').update({ role: 'keeper' }).eq('id', user.id)
      await fetchProfile(user)
      setStep(3)
    } catch (err) { toast.error(err.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-parchment-100 flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-lg">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            {STEPS.map((s, i) => (
              <div key={i} className="flex items-center gap-2 flex-1 last:flex-none">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-sans font-medium transition-colors ${i < step ? 'bg-sage-500 text-white' : i === step ? 'bg-ink-800 text-parchment-100' : 'bg-parchment-300 text-ink-400'}`}>
                  {i < step ? <CheckCircle size={14} weight="fill" /> : i + 1}
                </div>
                {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 transition-colors ${i < step ? 'bg-sage-400' : 'bg-parchment-300'}`} />}
              </div>
            ))}
          </div>
          <p className="text-xs font-sans text-ink-400">Step {step + 1} of {STEPS.length} — {STEPS[step]}</p>
        </div>

        <div className="bg-parchment-50 border border-parchment-300 rounded-sm p-7">
          {step === 0 && (
            <div>
              <div className="flex items-center gap-2.5 mb-6"><Buildings size={20} className="text-sienna-500" /><h2 className="font-serif text-xl text-ink-800">Tell us about your library</h2></div>
              <div className="space-y-4">
                <F label="Shop / Library name *"><input type="text" required value={form.shop_name} onChange={e => set('shop_name', e.target.value)} className="input-field" placeholder="Timbuktu Books & Co." /></F>
                <F label="Tagline"><input type="text" value={form.tagline} onChange={e => set('tagline', e.target.value)} className="input-field" placeholder="Rare books, curious minds." /></F>
                <F label="About your library"><textarea rows={4} value={form.bio} onChange={e => set('bio', e.target.value)} className="input-field resize-none" placeholder="Share your story…" /></F>
                <button onClick={() => { if (!form.shop_name.trim()) { toast.error('Shop name required'); return } setStep(1) }} className="btn-primary w-full justify-center mt-2">Continue →</button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <div className="flex items-center gap-2.5 mb-6"><MapPin size={20} className="text-sienna-500" /><h2 className="font-serif text-xl text-ink-800">Where can readers find you?</h2></div>
              <div className="space-y-4">
                <F label="City / Area"><input type="text" value={form.location} onChange={e => set('location', e.target.value)} className="input-field" placeholder="Lagos, Lagos Island" /></F>
                <F label="Full address"><textarea rows={2} value={form.address} onChange={e => set('address', e.target.value)} className="input-field resize-none" placeholder="12 Freeman St, Lagos Island" /></F>
                <F label="Phone number"><input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} className="input-field" placeholder="+234 800 000 0000" /></F>
                <F label="Public email"><input type="email" value={form.email} onChange={e => set('email', e.target.value)} className="input-field" placeholder="hello@mybookshop.com" /></F>
                <div className="flex gap-3 mt-2"><button onClick={() => setStep(0)} className="btn-secondary flex-1 justify-center">← Back</button><button onClick={() => setStep(2)} className="btn-primary flex-1 justify-center">Continue →</button></div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="flex items-center gap-2.5 mb-6"><Upload size={20} className="text-sienna-500" /><h2 className="font-serif text-xl text-ink-800">Add your branding</h2></div>
              <div className="space-y-4">
                <div>
                  <label className="input-label">Logo (optional)</label>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-sm bg-parchment-200 border border-parchment-300 overflow-hidden flex items-center justify-center flex-shrink-0">
                      {logoPreview ? <img src={logoPreview} alt="" className="w-full h-full object-cover" /> : <Buildings size={24} className="text-ink-300" />}
                    </div>
                    <label className="btn-secondary text-sm cursor-pointer">
                      <Upload size={15} />Upload logo
                      <input type="file" accept="image/*" onChange={e => { const f = e.target.files[0]; if (!f) return; setLogoFile(f); setLogoPreview(URL.createObjectURL(f)) }} className="hidden" />
                    </label>
                  </div>
                </div>
                <F label="Website"><input type="url" value={form.website} onChange={e => set('website', e.target.value)} className="input-field" placeholder="https://mybookshop.com" /></F>
                <F label="Instagram handle">
                  <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 text-sm font-sans">@</span><input type="text" value={form.instagram} onChange={e => set('instagram', e.target.value)} className="input-field pl-7" placeholder="mybookshop" /></div>
                </F>
                <div className="flex gap-3 mt-4"><button onClick={() => setStep(1)} className="btn-secondary flex-1 justify-center">← Back</button><button onClick={handleFinish} disabled={loading} className="btn-primary flex-1 justify-center">{loading ? 'Setting up…' : 'Open my library ✓'}</button></div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="text-center py-6">
              <div className="w-16 h-16 rounded-full bg-sage-100 flex items-center justify-center mx-auto mb-5"><CheckCircle size={36} weight="fill" className="text-sage-500" /></div>
              <h2 className="font-serif text-2xl text-ink-800 mb-2">Library is open!</h2>
              <p className="font-sans text-sm text-ink-500 mb-6 max-w-xs mx-auto leading-relaxed">Your keeper profile is live. Start adding books to your inventory.</p>
              <button onClick={() => navigate('/keeper/inventory/add')} className="btn-primary">Add your first book →</button>
              <button onClick={() => navigate('/keeper')} className="btn-ghost block mx-auto mt-3 text-sm">Go to dashboard</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function F({ label, children }) {
  return <div><label className="input-label">{label}</label>{children}</div>
}

export default KeeperOnboarding
