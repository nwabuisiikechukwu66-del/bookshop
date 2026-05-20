import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { House, MagnifyingGlass, BookBookmark, ChatCircle, User, Books, List, X, SignIn, CaretRight } from '@phosphor-icons/react'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

const NAV = [
  { to:'/', icon:House, label:'Home', exact:true },
  { to:'/search', icon:MagnifyingGlass, label:'Browse' },
  { to:'/shelf', icon:BookBookmark, label:'My Shelf' },
  { to:'/messages', icon:ChatCircle, label:'Messages' },
  { to:'/profile', icon:User, label:'Profile' },
]

const Logo = () => (
  <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
    <rect width="32" height="32" rx="4" fill="#1c1a17"/>
    <path d="M9 6h14v22l-7-5-7 5V6z" fill="#f5f0e8"/>
    <rect x="12" y="10" width="8" height="1" rx="0.5" fill="#c45e1a" opacity="0.7"/>
    <rect x="12" y="13" width="6" height="1" rx="0.5" fill="#c45e1a" opacity="0.4"/>
  </svg>
)

function SidebarInner({ profile, keeperProfile, user, onSignOut, navigate, onNav }) {
  return (
    <div className="flex flex-col h-full">
      <div className="px-6 pt-6 pb-4 border-b border-parchment-200">
        <button onClick={() => { navigate('/'); onNav?.() }} className="flex items-center gap-3">
          <div className="w-8 h-8 flex-shrink-0"><Logo /></div>
          <div><h1 className="font-serif text-lg text-ink-800 leading-none">Bookshelf</h1><p className="text-xs font-sans text-ink-400 mt-0.5">Find your next read</p></div>
        </button>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV.map(({ to, icon:Icon, label, exact }) => (
          <NavLink key={to} to={to} end={exact} onClick={() => onNav?.()}
            className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-sm transition-colors text-sm font-sans ${isActive ? 'bg-parchment-200 text-sienna-700 font-medium' : 'text-ink-500 hover:bg-parchment-100 hover:text-ink-800'}`}>
            {({ isActive }) => <><Icon size={18} weight={isActive?'fill':'regular'} />{label}</>}
          </NavLink>
        ))}
        {keeperProfile && (
          <>
            <div className="pt-4 pb-1 px-3"><p className="text-[10px] uppercase tracking-widest font-sans text-ink-400 font-medium">My Library</p></div>
            <button onClick={() => { navigate('/keeper'); onNav?.() }}
              className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-sm text-sm font-sans text-ink-500 hover:bg-parchment-100 hover:text-ink-800 transition-colors">
              <span className="flex items-center gap-3"><Books size={18} />Keeper Dashboard</span>
              <CaretRight size={14} className="text-ink-300" />
            </button>
          </>
        )}
      </nav>
      <div className="px-3 pb-4 border-t border-parchment-200 pt-3">
        {user ? (
          <div>
            <div className="flex items-center gap-3 px-3 py-2 mb-1">
              <div className="w-8 h-8 rounded-full bg-parchment-300 overflow-hidden flex-shrink-0 flex items-center justify-center">
                {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" /> : <span className="font-serif text-sm text-ink-600">{profile?.full_name?.[0] || '?'}</span>}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-sans font-medium text-ink-700 truncate">{profile?.full_name}</p>
                <p className="text-xs font-sans text-ink-400 capitalize">{profile?.role}</p>
              </div>
            </div>
            <button onClick={onSignOut} className="w-full text-left px-3 py-2 text-xs font-sans text-ink-400 hover:text-sienna-600 transition-colors">Sign out</button>
          </div>
        ) : (
          <button onClick={() => { navigate('/auth'); onNav?.() }} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-sm text-sm font-sans text-sienna-600 hover:bg-sienna-50 transition-colors">
            <SignIn size={18} />Sign in
          </button>
        )}
      </div>
    </div>
  )
}

export default function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { user, profile, keeperProfile, signOut } = useAuthStore()
  const navigate = useNavigate()

  const handleSignOut = async () => { await signOut(); toast.success('Signed out'); navigate('/') }

  return (
    <div className="flex min-h-screen bg-parchment-100">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 border-r border-parchment-300 bg-parchment-50 fixed inset-y-0 left-0 z-30">
        <SidebarInner profile={profile} keeperProfile={keeperProfile} user={user} onSignOut={handleSignOut} navigate={navigate} />
      </aside>

      {/* Tablet icon rail */}
      <aside className="hidden md:flex lg:hidden flex-col w-16 border-r border-parchment-300 bg-parchment-50 fixed inset-y-0 left-0 z-30">
        <div className="flex flex-col items-center py-5 gap-1">
          <div className="w-9 h-9 mb-6"><Logo /></div>
          {NAV.map(({ to, icon:Icon, label, exact }) => (
            <NavLink key={to} to={to} end={exact} title={label}
              className={({ isActive }) => `flex flex-col items-center justify-center w-12 h-12 rounded-sm transition-colors ${isActive ? 'bg-parchment-200 text-sienna-600' : 'text-ink-400 hover:bg-parchment-100 hover:text-ink-700'}`}>
              <Icon size={22} /><span className="text-[9px] mt-0.5 font-sans">{label}</span>
            </NavLink>
          ))}
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 bg-parchment-50 h-full shadow-2xl">
            <button onClick={() => setDrawerOpen(false)} className="absolute top-4 right-4 p-1.5 rounded-sm hover:bg-parchment-200 text-ink-500"><X size={20} /></button>
            <SidebarInner profile={profile} keeperProfile={keeperProfile} user={user} onSignOut={handleSignOut} navigate={navigate} onNav={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      {/* Main */}
      <main className="flex-1 lg:ml-64 md:ml-16 pb-20 md:pb-0">
        {/* Mobile top bar */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 bg-parchment-50 border-b border-parchment-300 sticky top-0 z-20">
          <button onClick={() => setDrawerOpen(true)} className="p-1.5 rounded-sm hover:bg-parchment-200 text-ink-600"><List size={22} /></button>
          <div className="w-7 h-7"><Logo /></div>
          <NavLink to="/search" className="p-1.5 rounded-sm hover:bg-parchment-200 text-ink-600"><MagnifyingGlass size={22} /></NavLink>
        </div>
        <div className="page-enter"><Outlet /></div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-parchment-50 border-t border-parchment-300">
        <div className="flex">
          {NAV.map(({ to, icon:Icon, label, exact }) => (
            <NavLink key={to} to={to} end={exact}
              className={({ isActive }) => `flex-1 flex flex-col items-center py-2 gap-0.5 transition-colors ${isActive ? 'text-sienna-600' : 'text-ink-400 hover:text-ink-700'}`}>
              {({ isActive }) => <><Icon size={22} weight={isActive?'fill':'regular'} /><span className="text-[10px] font-sans">{label}</span></>}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
