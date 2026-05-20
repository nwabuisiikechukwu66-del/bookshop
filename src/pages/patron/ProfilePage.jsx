// ProfilePage.jsx
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { User, Upload, CheckCircle, Storefront, SignOut } from '@phosphor-icons/react'
import { useAuthStore } from '../../store/authStore'
import { uploadFile, getPublicUrl } from '../../lib/supabase'
import toast from 'react-hot-toast'

export function ProfilePage() {
  const { user, profile, updateProfile, signOut, keeperProfile } = useAuthStore()
  const [loading, setLoading] = useState(false)
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(profile?.avatar_url||null)
  const [form, setForm] = useState({ full_name:profile?.full_name||'', phone:profile?.phone||'', bio:profile?.bio||'' })
  const navigate = useNavigate()
  const set = (k,v) => setForm(f=>({...f,[k]:v}))

  const handleSave = async (e) => {
    e.preventDefault(); setLoading(true)
    try {
      let avatar_url = profile?.avatar_url
      if (avatarFile) {
        const ext = avatarFile.name.split('.').pop()
        const path = `avatars/${user.id}.${ext}`
        await uploadFile('avatars',path,avatarFile)
        avatar_url = getPublicUrl('avatars',path)
      }
      await updateProfile({...form,avatar_url})
      toast.success('Profile updated')
    } catch(err) { toast.error(err.message) }
    finally { setLoading(false) }
  }

  const handleSignOut = async () => { await signOut(); navigate('/'); toast.success('Signed out') }

  return (
    <div className="min-h-screen px-6 md:px-10 py-6 max-w-lg">
      <div className="mb-6"><p className="font-mono text-xs text-sienna-500 uppercase tracking-widest mb-1">Account</p><h1 className="font-serif text-2xl text-ink-800">Your profile</h1></div>
      <form onSubmit={handleSave} className="space-y-5">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-parchment-300 overflow-hidden flex items-center justify-center flex-shrink-0 border border-parchment-300">
            {avatarPreview?<img src={avatarPreview} alt="" className="w-full h-full object-cover"/>:<User size={28} className="text-ink-400"/>}
          </div>
          <label className="btn-secondary text-sm cursor-pointer">
            <Upload size={15}/>Change photo
            <input type="file" accept="image/*" onChange={e=>{const f=e.target.files[0];if(!f)return;setAvatarFile(f);setAvatarPreview(URL.createObjectURL(f))}} className="hidden"/>
          </label>
        </div>
        <div><label className="input-label">Full name</label><input type="text" value={form.full_name} onChange={e=>set('full_name',e.target.value)} className="input-field"/></div>
        <div><label className="input-label">Email</label><input type="email" value={user?.email} disabled className="input-field opacity-60 cursor-not-allowed"/><p className="text-[10px] font-sans text-ink-400 mt-1">Email cannot be changed here</p></div>
        <div><label className="input-label">Phone</label><input type="tel" value={form.phone} onChange={e=>set('phone',e.target.value)} className="input-field" placeholder="+234…"/></div>
        <div><label className="input-label">Bio</label><textarea rows={3} value={form.bio} onChange={e=>set('bio',e.target.value)} className="input-field resize-none" placeholder="A few words about yourself as a reader…"/></div>
        <button type="submit" disabled={loading} className="btn-primary w-full justify-center">{loading?'Saving…':<><CheckCircle size={16}/>Save profile</>}</button>
      </form>
      <div className="mt-8 space-y-2 border-t border-parchment-300 pt-6">
        {keeperProfile
          ?<Link to="/keeper" className="flex items-center gap-3 px-4 py-3 rounded-sm hover:bg-parchment-200 transition-colors text-sm font-sans text-ink-600"><Storefront size={16}/>Go to Keeper Dashboard</Link>
          :<Link to="/auth?mode=keeper" className="flex items-center gap-3 px-4 py-3 rounded-sm hover:bg-parchment-200 transition-colors text-sm font-sans text-ink-600"><Storefront size={16}/>Open a keeper account</Link>
        }
        <button onClick={handleSignOut} className="w-full flex items-center gap-3 px-4 py-3 rounded-sm hover:bg-sienna-50 text-sienna-600 text-sm font-sans transition-colors"><SignOut size={16}/>Sign out</button>
      </div>
    </div>
  )
}

export default ProfilePage
