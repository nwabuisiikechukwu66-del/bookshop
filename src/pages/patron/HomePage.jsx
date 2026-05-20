import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MagnifyingGlass, ArrowRight, BookOpen, Tag, ArrowDown, Sparkle } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import BookCard, { BookCardSkeleton } from '../../components/book/BookCard'

const GENRES = ['Fiction','Non-Fiction','Science','History','Biography','Philosophy','Poetry','Business','Children','Self-Help','Art','Religion']

export default function HomePage() {
  const [query, setQuery] = useState('')
  const [featured, setFeatured] = useState([])
  const [recent, setRecent] = useState([])
  const [keepers, setKeepers] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const load = async () => {
      const [fRes, rRes, kRes] = await Promise.all([
        supabase.from('book_listings').select('*').eq('active',true).eq('featured',true).limit(6),
        supabase.from('book_listings').select('*').eq('active',true).order('created_at',{ascending:false}).limit(12),
        supabase.from('keeper_profiles').select('*').eq('verified',true).limit(8),
      ])
      setFeatured(fRes.data||[]); setRecent(rRes.data||[]); setKeepers(kRes.data||[])
      setLoading(false)
    }
    load()
  }, [])

  const handleSearch = (e) => { e.preventDefault(); if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`) }

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative px-6 pt-12 pb-10 md:px-10 md:pt-16 overflow-hidden border-b border-parchment-300">
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          {Array.from({length:18}).map((_,i) => <div key={i} className="absolute left-0 right-0 border-t border-parchment-300/50" style={{top:`${(i+1)*28}px`}} />)}
        </div>
        <div className="relative max-w-2xl">
          <p className="font-mono text-xs text-sienna-500 uppercase tracking-widest mb-3">— The Library Network</p>
          <h1 className="font-serif text-4xl md:text-5xl text-ink-800 leading-tight mb-4">
            Every book,<br /><em className="text-sienna-600 not-italic">every library,</em><br />one shelf.
          </h1>
          <p className="font-sans text-ink-500 text-base leading-relaxed mb-8 max-w-lg">Browse books from libraries and bookshops near you. Rent, buy, or download — from rare tomes to new releases.</p>
          <form onSubmit={handleSearch} className="flex gap-2 max-w-xl">
            <div className="flex-1 relative">
              <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input type="text" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by title, author, ISBN…" className="input-field pl-9" />
            </div>
            <button type="submit" className="btn-primary whitespace-nowrap">Search</button>
          </form>
          <div className="flex flex-wrap gap-2 mt-5">
            {GENRES.slice(0,8).map(g => (
              <Link key={g} to={`/search?genre=${g}`} className="px-3 py-1 text-xs font-sans font-medium text-ink-500 border border-parchment-300 rounded-sm bg-parchment-50 hover:border-sienna-300 hover:text-sienna-700 transition-colors">{g}</Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 md:px-10 py-8 border-b border-parchment-300 bg-parchment-50">
        <div className="flex flex-col sm:flex-row gap-6 max-w-3xl">
          {[{icon:BookOpen,label:'Rent',desc:'Borrow physical books from local libraries for days or weeks.'},{icon:Tag,label:'Buy',desc:'Purchase books outright — new or second-hand, from any keeper.'},{icon:ArrowDown,label:'Download',desc:'Get instant access to digital editions — free or paid.'}].map(({icon:Icon,label,desc}) => (
            <div key={label} className="flex gap-4 flex-1">
              <div className="w-9 h-9 flex-shrink-0 flex items-center justify-center bg-parchment-200 rounded-sm"><Icon size={18} className="text-sienna-600"/></div>
              <div><h3 className="font-serif text-sm text-ink-700 font-medium">{label}</h3><p className="text-xs font-sans text-ink-400 mt-0.5 leading-relaxed">{desc}</p></div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured */}
      {(loading||featured.length>0) && (
        <section className="px-6 md:px-10 py-8 border-b border-parchment-300">
          <SectionHeader title="Featured" icon={Sparkle} to="/search?featured=true" />
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4 mt-5">
            {loading ? Array.from({length:6}).map((_,i)=><BookCardSkeleton key={i}/>) : featured.map(b=><BookCard key={b.id} book={b}/>)}
          </div>
        </section>
      )}

      {/* Recent */}
      <section className="px-6 md:px-10 py-8 border-b border-parchment-300">
        <SectionHeader title="Just added" to="/search?sort=newest" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4 mt-5">
          {loading ? Array.from({length:12}).map((_,i)=><BookCardSkeleton key={i}/>) : recent.map(b=><BookCard key={b.id} book={b}/>)}
        </div>
      </section>

      {/* Genres */}
      <section className="px-6 md:px-10 py-8 border-b border-parchment-300">
        <SectionHeader title="Browse by genre" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-5">
          {GENRES.map((genre,i) => {
            const hue = (i*29+20)%360
            return (
              <Link key={genre} to={`/search?genre=${genre}`} className="group relative overflow-hidden rounded-sm border border-parchment-300 p-4 hover:border-parchment-400 transition-all hover:-translate-y-0.5" style={{background:`hsl(${hue},20%,94%)`}}>
                <span className="font-serif text-sm text-ink-700 group-hover:text-sienna-700 transition-colors">{genre}</span>
                <ArrowRight size={14} className="absolute bottom-3 right-3 text-ink-300 group-hover:text-sienna-500 transition-colors"/>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Keepers */}
      {(loading||keepers.length>0) && (
        <section className="px-6 md:px-10 py-8 border-b border-parchment-300">
          <SectionHeader title="Libraries & Bookshops" to="/search?view=keepers" />
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-5">
            {loading ? Array.from({length:4}).map((_,i)=><KeeperSkeleton key={i}/>) : keepers.map(k=><KeeperCard key={k.id} keeper={k}/>)}
          </div>
        </section>
      )}

      {/* Keeper CTA */}
      <section className="px-6 md:px-10 py-12">
        <div className="max-w-xl bg-ink-800 text-parchment-100 p-8 rounded-sm relative overflow-hidden">
          <div className="absolute inset-0 opacity-5" style={{backgroundImage:'repeating-linear-gradient(0deg,transparent,transparent 27px,rgba(245,240,232,0.3) 27px,rgba(245,240,232,0.3) 28px)'}}/>
          <div className="relative">
            <p className="font-mono text-xs text-sienna-400 uppercase tracking-widest mb-2">For libraries & bookshops</p>
            <h2 className="font-serif text-2xl text-parchment-100 mb-3">List your collection</h2>
            <p className="font-sans text-sm text-parchment-400 leading-relaxed mb-6">Join the network. Upload your inventory, set your prices, and reach readers across the city.</p>
            <Link to="/auth?mode=keeper" className="btn-sienna text-sm">Open a keeper account</Link>
          </div>
        </div>
      </section>
    </div>
  )
}

function SectionHeader({ title, icon:Icon, to }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="font-serif text-xl text-ink-800 flex items-center gap-2">{Icon&&<Icon size={18} className="text-sienna-500" weight="fill"/>}{title}</h2>
      {to && <Link to={to} className="flex items-center gap-1 text-xs font-sans text-ink-400 hover:text-sienna-600 transition-colors">See all<ArrowRight size={12}/></Link>}
    </div>
  )
}

function KeeperCard({ keeper }) {
  const hue = (keeper.shop_name?.charCodeAt(0)||65)*13%360
  return (
    <Link to={`/library/${keeper.id}`} className="group block book-card overflow-hidden">
      <div className="h-20 bg-parchment-300 overflow-hidden relative">
        {keeper.banner_url ? <img src={keeper.banner_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"/> : <div className="w-full h-full" style={{background:`linear-gradient(135deg,hsl(${hue},25%,70%),hsl(${hue},20%,58%))`}}/>}
      </div>
      <div className="px-4 pt-3 pb-4 flex gap-3">
        <div className="w-10 h-10 rounded-sm bg-parchment-200 overflow-hidden flex-shrink-0 border border-parchment-300 flex items-center justify-center -mt-6 shadow-sm relative z-10">
          {keeper.logo_url ? <img src={keeper.logo_url} alt="" className="w-full h-full object-cover"/> : <span className="font-serif text-lg text-ink-500">{keeper.shop_name?.[0]}</span>}
        </div>
        <div className="min-w-0 mt-0.5">
          <h3 className="font-serif text-sm text-ink-800 group-hover:text-sienna-700 transition-colors truncate">{keeper.shop_name}</h3>
          {keeper.location && <p className="text-xs font-sans text-ink-400 truncate mt-0.5">{keeper.location}</p>}
        </div>
      </div>
    </Link>
  )
}

function KeeperSkeleton() {
  return <div className="book-card overflow-hidden"><div className="h-20 skeleton"/><div className="px-4 pt-3 pb-4 flex gap-3"><div className="w-10 h-10 skeleton rounded-sm -mt-6 flex-shrink-0"/><div className="flex-1 space-y-2 mt-1"><div className="skeleton h-3 w-3/4 rounded"/><div className="skeleton h-2.5 w-1/2 rounded"/></div></div></div>
}
