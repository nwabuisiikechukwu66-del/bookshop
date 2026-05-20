import { useState, useEffect } from 'react'
import { supabase, uploadFile, getPublicUrl } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { Upload, CheckCircle } from '@phosphor-icons/react'
import toast from 'react-hot-toast'

export default function KeeperSettings() {
  const { keeperProfile, user, fetchProfile } = useAuthStore()
  const [loading, setLoading] = useState(false)
  const [logoFile, setLogoFile] = useState(null)
  const [logoPreview, setLogoPreview] = useState(null)
  const [form, setForm] = useState({ shop_name:'', tagline:'', bio:'', location:'', address:'', phone:'', email:'', website:'', instagram:'' })
  const set = (k,v) => setForm(f=>({...f,[k]:v}))

  useEffect(() => {
    if (keeperProfile) {
      setForm({ shop_name:keeperProfile.shop_name||'', tagline:keeperProfile.tagline||'', bio:keeperProfile.bio||'', location:keeperProfile.location||'', address:keeperProfile.address||'', phone:keeperProfile.phone||'', email:keeperProfile.email||'', website:keeperProfile.website||'', instagram:keeperProfile.instagram||'' })
      if (keeperProfile.logo_url) setLogoPreview(keeperProfile.logo_url)
    }
  }, [keeperProfile])

  const handleSave = async (e) => {
    e.preventDefault(); setLoading(true)
    try {
      let logo_url = keeperProfile?.logo_url
      if (logoFile) {
        const ext = logoFile.name.split('.').pop()
        const path = `logos/${user.id}.${ext}`
        await uploadFile('keeper-assets', path, logoFile)
        logo_url = getPublicUrl('keeper-assets', path)
      }
      const { error } = await supabase.from('keeper_profiles').update({ ...form, logo_url }).eq('id', keeperProfile.id)
      if (error) throw error
      await fetchProfile(user)
      toast.success('Settings saved')
    } catch(err) { toast.error(err.message) }
    finally { setLoading(false) }
  }

  if (!keeperProfile) return null

  return (
    <div className="px-6 md:px-8 py-6 max-w-2xl">
      <div className="mb-6"><p className="font-mono text-xs text-sienna-500 uppercase tracking-widest mb-1">Settings</p><h1 className="font-serif text-2xl text-ink-800">Library profile</h1></div>
      <form onSubmit={handleSave} className="space-y-6">
        <div>
          <label className="input-label">Logo</label>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-sm border border-parchment-300 bg-parchment-200 overflow-hidden flex items-center justify-center flex-shrink-0">
              {logoPreview ? <img src={logoPreview} alt="" className="w-full h-full object-cover"/> : <span className="font-serif text-2xl text-ink-400">{form.shop_name?.[0]}</span>}
            </div>
            <label className="btn-secondary text-sm cursor-pointer">
              <Upload size={15}/>Change logo
              <input type="file" accept="image/*" onChange={e=>{const f=e.target.files[0];if(!f)return;setLogoFile(f);setLogoPreview(URL.createObjectURL(f))}} className="hidden"/>
            </label>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><label className="input-label">Shop / Library name *</label><input type="text" required value={form.shop_name} onChange={e=>set('shop_name',e.target.value)} className="input-field"/></div>
          <div className="sm:col-span-2"><label className="input-label">Tagline</label><input type="text" value={form.tagline} onChange={e=>set('tagline',e.target.value)} className="input-field" placeholder="Rare books, curious minds."/></div>
          <div className="sm:col-span-2"><label className="input-label">About</label><textarea rows={4} value={form.bio} onChange={e=>set('bio',e.target.value)} className="input-field resize-none"/></div>
          <div><label className="input-label">City / Area</label><input type="text" value={form.location} onChange={e=>set('location',e.target.value)} className="input-field"/></div>
          <div><label className="input-label">Phone</label><input type="tel" value={form.phone} onChange={e=>set('phone',e.target.value)} className="input-field"/></div>
          <div className="sm:col-span-2"><label className="input-label">Full address</label><textarea rows={2} value={form.address} onChange={e=>set('address',e.target.value)} className="input-field resize-none"/></div>
          <div><label className="input-label">Public email</label><input type="email" value={form.email} onChange={e=>set('email',e.target.value)} className="input-field"/></div>
          <div><label className="input-label">Website</label><input type="url" value={form.website} onChange={e=>set('website',e.target.value)} className="input-field" placeholder="https://"/></div>
          <div><label className="input-label">Instagram</label><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 text-sm">@</span><input type="text" value={form.instagram} onChange={e=>set('instagram',e.target.value)} className="input-field pl-7"/></div></div>
        </div>
        <div className="flex items-center gap-3 pt-2">
          <button type="submit" disabled={loading} className="btn-primary">{loading?'Saving…':<><CheckCircle size={16}/>Save changes</>}</button>
          {keeperProfile.verified && <span className="flex items-center gap-1.5 text-xs font-sans text-sage-600"><CheckCircle size={14} weight="fill"/>Verified keeper</span>}
        </div>
      </form>
    </div>
  )
}
