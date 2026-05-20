// BookDetailPage.jsx
import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { BookOpen, Tag, ArrowDown, Heart, Share, Star, MapPin, ArrowLeft, ChatCircle, Eye, Buildings } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { formatAmount, initiatePayment } from '../../lib/paystack'
import toast from 'react-hot-toast'
import BookCard, { BookCardSkeleton } from '../../components/book/BookCard'

export function BookDetailPage() {
  const { id } = useParams(); const navigate = useNavigate()
  const { user } = useAuthStore()
  const [book, setBook] = useState(null); const [keeper, setKeeper] = useState(null)
  const [related, setRelated] = useState([]); const [reviews, setReviews] = useState([])
  const [wishlist, setWishlist] = useState(false); const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null); const [rentDays, setRentDays] = useState(14)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      const { data:b } = await supabase.from('book_listings').select('*').eq('id',id).single()
      if (!b) { navigate('/search'); return }
      setBook(b)
      supabase.from('book_listings').update({ view_count:(b.view_count||0)+1 }).eq('id',id)
      const [{ data:k },{ data:rel },{ data:rev }] = await Promise.all([
        supabase.from('keeper_profiles').select('*').eq('id',b.keeper_id).single(),
        supabase.from('book_listings').select('*').eq('active',true).overlaps('genre',b.genre||[]).neq('id',id).limit(6),
        supabase.from('reviews').select('*,profiles(full_name)').eq('listing_id',id).order('created_at',{ascending:false}),
      ])
      setKeeper(k); setRelated(rel||[]); setReviews(rev||[])
      if (user) {
        const { data:wl } = await supabase.from('wishlists').select('id').eq('patron_id',user.id).eq('listing_id',id).single()
        setWishlist(!!wl)
      }
      setLoading(false)
    }
    load()
  }, [id,user])

  const toggleWishlist = async () => {
    if (!user) { navigate('/auth'); return }
    if (wishlist) { await supabase.from('wishlists').delete().eq('patron_id',user.id).eq('listing_id',id); setWishlist(false); toast.success('Removed from shelf') }
    else { await supabase.from('wishlists').insert({ patron_id:user.id, listing_id:id }); setWishlist(true); toast.success('Saved to shelf') }
  }

  const handleBuy = async () => {
    if (!user) { navigate('/auth'); return }; setActionLoading('buy')
    try {
      const ref = await initiatePayment({ email:user.email, amount:book.sale_price, metadata:{type:'purchase',listing_id:id} })
      await supabase.from('orders').insert({ patron_id:user.id, listing_id:id, keeper_id:book.keeper_id, type:'purchase', amount:book.sale_price, currency:'NGN', status:'paid', paystack_ref:ref.reference })
      toast.success('Purchase successful!'); navigate('/shelf')
    } catch(err) { if(err.message!=='Payment cancelled') toast.error(err.message) }
    finally { setActionLoading(null) }
  }

  const handleRent = async () => {
    if (!user) { navigate('/auth'); return }; setActionLoading('rent')
    const total = (book.rent_price_day*rentDays)+(book.rent_deposit||0)
    try {
      const ref = await initiatePayment({ email:user.email, amount:total, metadata:{type:'rental',listing_id:id,days:rentDays} })
      const { data:order } = await supabase.from('orders').insert({ patron_id:user.id, listing_id:id, keeper_id:book.keeper_id, type:'rental_deposit', amount:total, currency:'NGN', status:'paid', paystack_ref:ref.reference }).select().single()
      const now = new Date()
      await supabase.from('rentals').insert({ patron_id:user.id, listing_id:id, keeper_id:book.keeper_id, order_id:order.id, duration_days:rentDays, start_date:now.toISOString(), due_date:new Date(now.getTime()+rentDays*86400000).toISOString(), status:'active', deposit_amount:book.rent_deposit||0 })
      toast.success('Rental confirmed!'); navigate('/shelf')
    } catch(err) { if(err.message!=='Payment cancelled') toast.error(err.message) }
    finally { setActionLoading(null) }
  }

  const handleDownload = async () => {
    if (!user) { navigate('/auth'); return }; setActionLoading('download')
    try {
      if (!book.download_free && book.download_price>0) {
        const ref = await initiatePayment({ email:user.email, amount:book.download_price, metadata:{type:'download',listing_id:id} })
        await supabase.from('orders').insert({ patron_id:user.id, listing_id:id, keeper_id:book.keeper_id, type:'download', amount:book.download_price, currency:'NGN', status:'paid', paystack_ref:ref.reference })
      }
      const { getSignedUrl } = await import('../../lib/supabase')
      const url = await getSignedUrl('book-files',book.file_url,3600)
      await supabase.from('downloads').insert({ patron_id:user.id, listing_id:id, expires_at:new Date(Date.now()+3600000).toISOString() })
      const a=document.createElement('a'); a.href=url; a.download=`${book.title}.${book.file_format||'pdf'}`; document.body.appendChild(a); a.click(); document.body.removeChild(a)
      toast.success('Download started!')
    } catch(err) { if(err.message!=='Payment cancelled') toast.error(err.message) }
    finally { setActionLoading(null) }
  }

  if (loading) return <div className="px-6 md:px-10 py-8 max-w-5xl"><div className="md:grid md:grid-cols-3 md:gap-10"><div><div className="skeleton rounded-sm mb-4" style={{aspectRatio:'2/3'}}/><div className="space-y-2"><div className="skeleton h-10 rounded-sm"/><div className="skeleton h-10 rounded-sm"/></div></div><div className="md:col-span-2 mt-8 md:mt-0 space-y-4"><div className="skeleton h-4 w-24 rounded"/><div className="skeleton h-10 w-3/4 rounded"/><div className="skeleton h-5 w-1/3 rounded"/><div className="skeleton h-32 rounded-sm"/></div></div></div>

  const avgRating = reviews.length ? (reviews.reduce((s,r)=>s+r.rating,0)/reviews.length).toFixed(1) : null
  const hue = (book.title?.charCodeAt(0)||65)*37%360

  return (
    <div className="min-h-screen">
      <div className="px-6 md:px-10 pt-5"><button onClick={()=>navigate(-1)} className="flex items-center gap-1.5 text-xs font-sans text-ink-400 hover:text-ink-700 transition-colors"><ArrowLeft size={14}/>Back</button></div>
      <div className="px-6 md:px-10 py-6 max-w-5xl">
        <div className="md:grid md:grid-cols-3 md:gap-10">
          <div className="md:col-span-1">
            <div className="relative rounded-sm overflow-hidden shadow-book mb-5 max-w-xs mx-auto md:mx-0" style={{aspectRatio:'2/3',backgroundColor:book.cover_color||`hsl(${hue},25%,72%)`}}>
              {book.cover_url ? <img src={book.cover_url} alt={book.title} className="w-full h-full object-cover"/> : <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center" style={{background:`linear-gradient(135deg,hsl(${hue},25%,72%),hsl(${hue},20%,62%))`}}><p className="font-serif text-white/90 text-xl leading-tight font-medium">{book.title}</p><p className="font-mono text-white/60 text-sm mt-3">{book.author}</p></div>}
              <div className="absolute left-0 top-0 bottom-0 w-2 bg-gradient-to-r from-black/20 to-transparent pointer-events-none"/>
            </div>
            <div className="space-y-3 mb-4">
              {book.for_sale&&book.sale_price&&<button onClick={handleBuy} disabled={actionLoading==='buy'} className="btn-primary w-full justify-center"><Tag size={16}/>{actionLoading==='buy'?'Processing…':`Buy — ${formatAmount(book.sale_price)}`}</button>}
              {book.for_rent&&book.rent_price_day&&(
                <div className="space-y-2">
                  <div className="flex items-center gap-2"><label className="text-xs font-sans text-ink-500 whitespace-nowrap">Rent for</label><select value={rentDays} onChange={e=>setRentDays(Number(e.target.value))} className="input-field text-xs py-1.5 flex-1">{[7,14,21,30].map(d=><option key={d} value={d}>{d} days</option>)}</select></div>
                  <button onClick={handleRent} disabled={actionLoading==='rent'} className="btn-secondary w-full justify-center text-sm"><BookOpen size={16}/>{actionLoading==='rent'?'Processing…':`Rent — ${formatAmount((book.rent_price_day*rentDays)+(book.rent_deposit||0))}`}</button>
                  {book.rent_deposit>0&&<p className="text-[10px] font-sans text-ink-400 text-center">Includes {formatAmount(book.rent_deposit)} refundable deposit</p>}
                </div>
              )}
              {book.for_download&&<button onClick={handleDownload} disabled={actionLoading==='download'} className="btn-sienna w-full justify-center text-sm"><ArrowDown size={16}/>{actionLoading==='download'?'Processing…':book.download_free?'Download free':`Download — ${formatAmount(book.download_price)}`}</button>}
            </div>
            <div className="flex gap-2">
              <button onClick={toggleWishlist} className={`flex-1 btn-ghost text-sm border border-parchment-300 ${wishlist?'text-sienna-600 border-sienna-300':''}`}><Heart size={15} weight={wishlist?'fill':'regular'}/>{wishlist?'Saved':'Save'}</button>
              <button onClick={()=>navigator.share?.({title:book.title,url:window.location.href})} className="flex-1 btn-ghost text-sm border border-parchment-300"><Share size={15}/>Share</button>
            </div>
          </div>
          <div className="md:col-span-2 mt-8 md:mt-0">
            <div className="flex flex-wrap gap-1.5 mb-3">{book.genre?.map(g=><Link key={g} to={`/search?genre=${g}`} className="px-2 py-0.5 text-[10px] font-sans uppercase tracking-wider border border-parchment-300 text-ink-400 hover:text-sienna-600 hover:border-sienna-300 transition-colors rounded-sm">{g}</Link>)}</div>
            <h1 className="font-serif text-3xl md:text-4xl text-ink-800 leading-tight mb-1">{book.title}</h1>
            <p className="font-sans text-ink-500 text-base mb-4">by <span className="text-ink-700 font-medium">{book.author}</span></p>
            {avgRating&&<div className="flex items-center gap-2 mb-4"><div className="flex gap-0.5">{[1,2,3,4,5].map(n=><Star key={n} size={14} weight={n<=Math.round(avgRating)?'fill':'regular'} className="text-amber-400"/>)}</div><span className="text-sm font-sans text-ink-600">{avgRating}</span><span className="text-xs font-sans text-ink-400">({reviews.length} review{reviews.length!==1?'s':''})</span></div>}
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 py-4 border-y border-parchment-300 mb-5">
              {book.published_year&&<Meta k="Published" v={book.published_year}/>}
              {book.publisher&&<Meta k="Publisher" v={book.publisher}/>}
              {book.pages&&<Meta k="Pages" v={book.pages}/>}
              {book.language&&<Meta k="Language" v={book.language}/>}
              {book.isbn&&<Meta k="ISBN" v={book.isbn}/>}
              {book.condition&&<Meta k="Condition" v={book.condition.replace('_',' ')}/>}
              {book.for_download&&book.file_format&&<Meta k="Format" v={book.file_format.toUpperCase()}/>}
              {book.stock!==undefined&&book.for_sale&&<Meta k="In stock" v={`${book.stock} cop${book.stock!==1?'ies':'y'}`}/>}
            </div>
            {book.description&&<div className="mb-6"><h2 className="font-serif text-base text-ink-700 mb-2">About this book</h2><p className="font-sans text-sm text-ink-600 leading-relaxed whitespace-pre-line">{book.description}</p></div>}
            {keeper&&(
              <div className="border border-parchment-300 rounded-sm p-4 flex gap-4 mb-6">
                <div className="w-12 h-12 flex-shrink-0 rounded-sm bg-parchment-200 overflow-hidden flex items-center justify-center">{keeper.logo_url?<img src={keeper.logo_url} alt="" className="w-full h-full object-cover"/>:<Buildings size={20} className="text-ink-400"/>}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-sans text-ink-400 mb-0.5">Listed by</p>
                  <Link to={`/library/${keeper.id}`} className="font-serif text-base text-ink-800 hover:text-sienna-700 transition-colors">{keeper.shop_name}</Link>
                  {keeper.location&&<p className="flex items-center gap-1 text-xs font-sans text-ink-400 mt-0.5"><MapPin size={11}/>{keeper.location}</p>}
                </div>
                <div className="flex gap-2 items-start">
                  <Link to={`/library/${keeper.id}`} className="btn-ghost text-xs border border-parchment-300"><Eye size={13}/>View</Link>
                  <Link to={`/messages?keeper=${keeper.id}&book=${id}`} className="btn-ghost text-xs border border-parchment-300"><ChatCircle size={13}/>Chat</Link>
                </div>
              </div>
            )}
            {reviews.length>0&&(
              <div>
                <h2 className="font-serif text-base text-ink-700 mb-4">Reviews <span className="text-ink-400 text-sm font-sans font-normal">({reviews.length})</span></h2>
                <div className="space-y-4">{reviews.slice(0,5).map(r=>(
                  <div key={r.id} className="border-b border-parchment-200 pb-4 last:border-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="w-6 h-6 rounded-full bg-parchment-300 flex items-center justify-center text-xs font-serif text-ink-600">{r.profiles?.full_name?.[0]}</div>
                      <span className="text-xs font-sans font-medium text-ink-600">{r.profiles?.full_name}</span>
                      <div className="flex gap-0.5 ml-auto">{[1,2,3,4,5].map(n=><Star key={n} size={11} weight={n<=r.rating?'fill':'regular'} className="text-amber-400"/>)}</div>
                    </div>
                    {r.body&&<p className="text-xs font-sans text-ink-500 leading-relaxed">{r.body}</p>}
                  </div>
                ))}</div>
              </div>
            )}
          </div>
        </div>
        {related.length>0&&(
          <div className="mt-12 pt-8 border-t border-parchment-300">
            <h2 className="font-serif text-xl text-ink-800 mb-5">You might also like</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">{related.map(b=><BookCard key={b.id} book={b}/>)}</div>
          </div>
        )}
      </div>
    </div>
  )
}

function Meta({ k, v }) {
  return <div><p className="text-[10px] uppercase tracking-wider font-sans text-ink-400 font-medium">{k}</p><p className="text-sm font-sans text-ink-700 mt-0.5">{v}</p></div>
}

export default BookDetailPage
