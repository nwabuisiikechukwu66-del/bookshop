import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Tag, ArrowDown, Heart, Clock, CheckCircle, Warning } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { formatAmount } from '../../lib/paystack'
import { format, formatDistanceToNow } from 'date-fns'

export default function MyShelfPage() {
  const { user } = useAuthStore()
  const [tab, setTab] = useState('rentals')
  const [rentals, setRentals] = useState([]); const [orders, setOrders] = useState([])
  const [downloads, setDownloads] = useState([]); const [wishlist, setWishlist] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    const load = async () => {
      setLoading(true)
      const [rRes,oRes,dRes,wRes] = await Promise.all([
        supabase.from('rentals').select('*,book_listings(id,title,author,cover_url,cover_color),keeper_profiles(shop_name)').eq('patron_id',user.id).order('created_at',{ascending:false}),
        supabase.from('orders').select('*,book_listings(id,title,author,cover_url,cover_color)').eq('patron_id',user.id).eq('type','purchase').eq('status','paid').order('created_at',{ascending:false}),
        supabase.from('downloads').select('*,book_listings(id,title,author,cover_url,cover_color,file_url,file_format)').eq('patron_id',user.id).order('downloaded_at',{ascending:false}),
        supabase.from('wishlists').select('*,book_listings(id,title,author,cover_url,cover_color,for_sale,sale_price,for_rent,rent_price_day)').eq('patron_id',user.id).order('created_at',{ascending:false}),
      ])
      setRentals(rRes.data||[]); setOrders(oRes.data||[]); setDownloads(dRes.data||[]); setWishlist(wRes.data||[])
      setLoading(false)
    }; load()
  }, [user])

  const removeWishlist = async (listingId) => {
    await supabase.from('wishlists').delete().eq('patron_id',user.id).eq('listing_id',listingId)
    setWishlist(prev=>prev.filter(w=>w.listing_id!==listingId))
  }

  const redownload = async (dl) => {
    const { getSignedUrl } = await import('../../lib/supabase')
    const url = await getSignedUrl('book-files',dl.book_listings.file_url,3600)
    const a=document.createElement('a'); a.href=url; a.download=`${dl.book_listings.title}.${dl.book_listings.file_format||'pdf'}`; document.body.appendChild(a); a.click(); document.body.removeChild(a)
  }

  const TABS = [
    {key:'rentals',label:'Rentals',icon:BookOpen,count:rentals.length},
    {key:'purchases',label:'Purchases',icon:Tag,count:orders.length},
    {key:'downloads',label:'Downloads',icon:ArrowDown,count:downloads.length},
    {key:'saved',label:'Saved',icon:Heart,count:wishlist.length},
  ]

  return (
    <div className="min-h-screen px-6 md:px-10 py-6 max-w-4xl">
      <div className="mb-6"><p className="font-mono text-xs text-sienna-500 uppercase tracking-widest mb-1">My collection</p><h1 className="font-serif text-2xl text-ink-800">My Shelf</h1></div>
      <div className="flex border-b border-parchment-300 mb-6 gap-1 overflow-x-auto">
        {TABS.map(({key,label,icon:Icon,count})=>(
          <button key={key} onClick={()=>setTab(key)} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-sans whitespace-nowrap border-b-2 transition-colors ${tab===key?'border-sienna-500 text-sienna-700 font-medium':'border-transparent text-ink-400 hover:text-ink-700'}`}>
            <Icon size={15}/>{label}
            {count>0&&<span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${tab===key?'bg-sienna-100 text-sienna-700':'bg-parchment-300 text-ink-500'}`}>{count}</span>}
          </button>
        ))}
      </div>
      {loading ? <div className="space-y-3">{Array.from({length:4}).map((_,i)=><div key={i} className="skeleton h-20 rounded-sm"/>)}</div> : (
        <>
          {tab==='rentals'&&(rentals.length===0?<Empty label="No rentals" sub="Rent books from local libraries." to="/search?type=rent" cta="Browse rentals"/>:
            <div className="space-y-3">{rentals.map(r=>{
              const due=r.due_date?new Date(r.due_date):null
              const daysLeft=due?Math.ceil((due-Date.now())/86400000):null
              const overdue=daysLeft!==null&&daysLeft<0&&r.status==='active'
              return <Card key={r.id} book={r.book_listings}><div className="flex-1 min-w-0"><Link to={`/book/${r.book_listings?.id}`} className="font-serif text-base text-ink-800 hover:text-sienna-700 line-clamp-1">{r.book_listings?.title}</Link><p className="text-xs font-sans text-ink-400">{r.book_listings?.author}</p><p className="text-xs font-sans text-ink-400 mt-0.5">From {r.keeper_profiles?.shop_name}</p></div><div className="text-right flex-shrink-0"><div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-sm text-xs font-sans font-medium ${overdue?'bg-sienna-100 text-sienna-700':r.status==='returned'?'bg-parchment-200 text-ink-500':'bg-sage-100 text-sage-700'}`}>{overdue?<Warning size={11}/>:r.status==='returned'?<CheckCircle size={11}/>:<Clock size={11}/>}{r.status==='returned'?'Returned':overdue?`${Math.abs(daysLeft)}d overdue`:due?`${daysLeft}d left`:r.status}</div>{due&&r.status!=='returned'&&<p className="text-[10px] font-sans text-ink-400 mt-1">Due {format(due,'dd MMM yyyy')}</p>}</div></Card>
            })}</div>
          )}
          {tab==='purchases'&&(orders.length===0?<Empty label="No purchases yet" sub="Buy books from our keeper network." to="/search?type=sale" cta="Browse books"/>:
            <div className="space-y-3">{orders.map(o=><Card key={o.id} book={o.book_listings}><div className="flex-1 min-w-0"><Link to={`/book/${o.book_listings?.id}`} className="font-serif text-base text-ink-800 hover:text-sienna-700 line-clamp-1">{o.book_listings?.title}</Link><p className="text-xs font-sans text-ink-400">{o.book_listings?.author}</p></div><div className="text-right flex-shrink-0"><p className="text-sm font-sans font-semibold text-ink-700">{formatAmount(o.amount)}</p><p className="text-[10px] font-sans text-ink-400 mt-0.5">{format(new Date(o.created_at),'dd MMM yyyy')}</p></div></Card>)}</div>
          )}
          {tab==='downloads'&&(downloads.length===0?<Empty label="No downloads" sub="Download digital books instantly." to="/search?type=download" cta="Browse downloads"/>:
            <div className="space-y-3">{downloads.map(d=><Card key={d.id} book={d.book_listings}><div className="flex-1 min-w-0"><Link to={`/book/${d.book_listings?.id}`} className="font-serif text-base text-ink-800 hover:text-sienna-700 line-clamp-1">{d.book_listings?.title}</Link><p className="text-xs font-sans text-ink-400">{d.book_listings?.author}</p><p className="text-xs font-sans text-ink-400 mt-0.5">Downloaded {formatDistanceToNow(new Date(d.downloaded_at),{addSuffix:true})}</p></div>{d.book_listings?.file_url&&<button onClick={()=>redownload(d)} className="btn-ghost text-xs border border-parchment-300 flex-shrink-0"><ArrowDown size={13}/>Re-download</button>}</Card>)}</div>
          )}
          {tab==='saved'&&(wishlist.length===0?<Empty label="Nothing saved yet" sub="Tap the heart on any book to save it." to="/search" cta="Explore books"/>:
            <div className="space-y-3">{wishlist.map(w=><Card key={w.id} book={w.book_listings}><div className="flex-1 min-w-0"><Link to={`/book/${w.book_listings?.id}`} className="font-serif text-base text-ink-800 hover:text-sienna-700 line-clamp-1">{w.book_listings?.title}</Link><p className="text-xs font-sans text-ink-400">{w.book_listings?.author}</p>{w.book_listings?.for_sale&&w.book_listings?.sale_price&&<p className="text-xs font-sans font-medium text-ink-600 mt-1">{formatAmount(w.book_listings.sale_price)}</p>}</div><div className="flex gap-2 items-center flex-shrink-0"><Link to={`/book/${w.book_listings?.id}`} className="btn-secondary text-xs">View</Link><button onClick={()=>removeWishlist(w.listing_id)} className="p-1.5 text-ink-300 hover:text-sienna-600"><Heart size={15} weight="fill"/></button></div></Card>)}</div>
          )}
        </>
      )}
    </div>
  )
}

function Card({ book, children }) {
  return (
    <div className="flex items-center gap-4 bg-parchment-50 border border-parchment-200 rounded-sm px-4 py-3">
      <div className="w-10 h-14 flex-shrink-0 rounded-sm overflow-hidden" style={{backgroundColor:book?.cover_color||'#c9b08a'}}>
        {book?.cover_url?<img src={book.cover_url} alt="" className="w-full h-full object-cover"/>:<div className="w-full h-full flex items-center justify-center"><span className="font-serif text-lg text-white/70">{book?.title?.[0]}</span></div>}
      </div>
      {children}
    </div>
  )
}

function Empty({ label, sub, to, cta }) {
  return <div className="py-20 text-center"><p className="font-serif text-lg text-ink-500 mb-2">{label}</p><p className="text-sm font-sans text-ink-400 mb-5">{sub}</p><Link to={to} className="btn-primary text-sm">{cta}</Link></div>
}
