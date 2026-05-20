// ── KeeperPublicPage ──
import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { MapPin, Globe, ChatCircle, Buildings } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import BookCard, { BookCardSkeleton } from '../../components/book/BookCard'

export function KeeperPublicPage() {
  const { id } = useParams(); const { user } = useAuthStore()
  const [keeper, setKeeper] = useState(null); const [books, setBooks] = useState([]); const [loading, setLoading] = useState(true); const [filter, setFilter] = useState('all')
  useEffect(() => {
    const load = async () => {
      const [{ data:k },{ data:b }] = await Promise.all([
        supabase.from('keeper_profiles').select('*').eq('id',id).single(),
        supabase.from('book_listings').select('*').eq('keeper_id',id).eq('active',true).order('created_at',{ascending:false}),
      ])
      setKeeper(k); setBooks(b||[]); setLoading(false)
    }; load()
  }, [id])
  const filtered = filter==='all'?books:filter==='sale'?books.filter(b=>b.for_sale):filter==='rent'?books.filter(b=>b.for_rent):books.filter(b=>b.for_download)
  if (loading) return <div className="px-6 md:px-10 py-6 max-w-4xl"><div className="skeleton h-32 rounded-sm mb-4"/><div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mt-5">{Array.from({length:8}).map((_,i)=><BookCardSkeleton key={i}/>)}</div></div>
  if (!keeper) return <div className="p-10 text-center font-serif text-ink-400">Library not found</div>
  const hue=(keeper.shop_name?.charCodeAt(0)||65)*13%360
  return (
    <div className="min-h-screen">
      <div className="h-36 md:h-48 bg-parchment-300 relative overflow-hidden">
        {keeper.banner_url?<img src={keeper.banner_url} alt="" className="w-full h-full object-cover"/>:<div className="w-full h-full" style={{background:`linear-gradient(135deg,hsl(${hue},25%,70%),hsl(${hue},20%,58%))`}}/>}
      </div>
      <div className="px-6 md:px-10 max-w-4xl">
        <div className="flex items-end gap-5 -mt-10 mb-5 relative z-10">
          <div className="w-20 h-20 rounded-sm border-4 border-parchment-100 bg-parchment-200 overflow-hidden flex-shrink-0 flex items-center justify-center shadow-book">
            {keeper.logo_url?<img src={keeper.logo_url} alt="" className="w-full h-full object-cover"/>:<Buildings size={28} className="text-ink-400"/>}
          </div>
          <div className="pb-1 flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-serif text-2xl text-ink-800">{keeper.shop_name}</h1>
              {keeper.verified&&<span className="text-[10px] font-sans uppercase tracking-wider bg-sage-100 text-sage-700 px-2 py-0.5 rounded-sm">Verified</span>}
            </div>
            {keeper.tagline&&<p className="font-mono text-xs text-ink-500 mt-0.5 italic">"{keeper.tagline}"</p>}
          </div>
          {user&&<Link to={`/messages?keeper=${id}`} className="btn-secondary text-sm flex-shrink-0 pb-1"><ChatCircle size={15}/>Message</Link>}
        </div>
        <div className="flex flex-wrap gap-4 mb-5 pb-5 border-b border-parchment-300">
          {keeper.location&&<span className="flex items-center gap-1.5 text-xs font-sans text-ink-500"><MapPin size={13}/>{keeper.location}</span>}
          {keeper.website&&<a href={keeper.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs font-sans text-sienna-600 hover:underline"><Globe size={13}/>Website</a>}
          <span className="text-xs font-sans text-ink-400">{books.length} listing{books.length!==1?'s':''}</span>
        </div>
        {keeper.bio&&<p className="font-sans text-sm text-ink-500 leading-relaxed mb-6 max-w-xl">{keeper.bio}</p>}
        <div className="flex gap-1 mb-5 border border-parchment-300 rounded-sm overflow-hidden w-fit">
          {['all','sale','rent','download'].map(f=><button key={f} onClick={()=>setFilter(f)} className={`px-4 py-1.5 text-xs font-sans font-medium capitalize transition-colors ${filter===f?'bg-ink-800 text-parchment-100':'text-ink-500 hover:bg-parchment-200'}`}>{f==='all'?'All':f==='sale'?'For sale':f==='rent'?'For rent':'Downloads'}</button>)}
        </div>
        {filtered.length===0?<div className="py-12 text-center"><p className="font-serif text-ink-400">No books in this category</p></div>:<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 pb-10">{filtered.map(b=><BookCard key={b.id} book={b}/>)}</div>}
      </div>
    </div>
  )
}

export default KeeperPublicPage
