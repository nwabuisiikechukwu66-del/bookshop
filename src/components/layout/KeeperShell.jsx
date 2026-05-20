import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { ChartBar, Books, ShoppingBag, ArrowsClockwise, ChatCircle, Gear, ArrowLeft, List, X, Storefront } from '@phosphor-icons/react'
import { useAuthStore } from '../../store/authStore'

const KEEPER_NAV = [
  { to:'/keeper', icon:ChartBar, label:'Dashboard', exact:true },
  { to:'/keeper/inventory', icon:Books, label:'Inventory' },
  { to:'/keeper/orders', icon:ShoppingBag, label:'Orders' },
  { to:'/keeper/rentals', icon:ArrowsClockwise, label:'Rentals' },
  { to:'/keeper/messages', icon:ChatCircle, label:'Messages' },
  { to:'/keeper/settings', icon:Gear, label:'Settings' },
]

function KeeperNav({ keeperProfile, profile, navigate, onNav }) {
  return (
    <div className="flex flex-col h-full">
      <div className="px-5 pt-6 pb-4 border-b border-ink-700">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-sm bg-parchment-300 overflow-hidden flex-shrink-0 flex items-center justify-center">
            {keeperProfile?.logo_url ? <img src={keeperProfile.logo_url} alt="" className="w-full h-full object-cover" /> : <Storefront size={18} className="text-ink-500" />}
          </div>
          <div className="min-w-0">
            <p className="font-serif text-sm text-parchment-100 truncate leading-tight">{keeperProfile?.shop_name || 'My Library'}</p>
            <p className="text-xs font-sans text-parchment-400 mt-0.5 capitalize">{profile?.role}</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {KEEPER_NAV.map(({ to, icon:Icon, label, exact }) => (
          <NavLink key={to} to={to} end={exact} onClick={() => onNav?.()}
            className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm font-sans transition-colors ${isActive ? 'bg-sienna-500/20 text-sienna-300 font-medium' : 'text-parchment-400 hover:bg-ink-700 hover:text-parchment-200'}`}>
            {({ isActive }) => <><Icon size={17} weight={isActive?'fill':'regular'} />{label}</>}
          </NavLink>
        ))}
      </nav>
      <div className="px-3 pb-5 border-t border-ink-700 pt-3">
        <button onClick={() => navigate('/')} className="w-full flex items-center gap-2 px-3 py-2 text-xs font-sans text-parchment-500 hover:text-parchment-300 transition-colors">
          <ArrowLeft size={14} />Back to Bookshelf
        </button>
      </div>
    </div>
  )
}

export default function KeeperShell() {
  const [open, setOpen] = useState(false)
  const { profile, keeperProfile } = useAuthStore()
  const navigate = useNavigate()
  return (
    <div className="flex min-h-screen bg-parchment-100">
      <aside className="hidden md:flex flex-col w-60 border-r border-parchment-300 bg-ink-800 fixed inset-y-0 left-0 z-30">
        <KeeperNav keeperProfile={keeperProfile} profile={profile} navigate={navigate} />
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="absolute inset-0 bg-ink-900/50" onClick={() => setOpen(false)} />
          <div className="relative w-64 bg-ink-800 h-full">
            <button onClick={() => setOpen(false)} className="absolute top-4 right-4 text-parchment-400 p-1"><X size={20} /></button>
            <KeeperNav keeperProfile={keeperProfile} profile={profile} navigate={navigate} onNav={() => setOpen(false)} />
          </div>
        </div>
      )}
      <main className="flex-1 md:ml-60">
        <div className="md:hidden flex items-center gap-3 px-4 py-3 bg-ink-800 text-parchment-100">
          <button onClick={() => setOpen(true)} className="p-1"><List size={22} /></button>
          <span className="font-serif text-base">{keeperProfile?.shop_name || 'My Library'}</span>
        </div>
        <div className="page-enter"><Outlet /></div>
      </main>
    </div>
  )
}
