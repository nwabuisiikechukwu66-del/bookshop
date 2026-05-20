// CheckoutPage.jsx
import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Lock, CheckCircle } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { formatAmount, initiatePayment } from '../../lib/paystack'
import toast from 'react-hot-toast'

export function CheckoutPage() {
  const { type, id } = useParams()
  const { user } = useAuthStore(); const navigate = useNavigate()
  const [book, setBook] = useState(null); const [keeper, setKeeper] = useState(null)
  const [loading, setLoading] = useState(true); const [paying, setPaying] = useState(false)
  const [rentDays, setRentDays] = useState(14)

  useEffect(() => {
    const load = async () => {
      const { data:b } = await supabase.from('book_listings').select('*').eq('id',id).single()
      if (!b) { navigate('/search'); return }; setBook(b)
      const { data:k } = await supabase.from('keeper_profiles').select('*').eq('id',b.keeper_id).single()
      setKeeper(k); setLoading(false)
    }; load()
  }, [id])

  const getAmount = () => {
    if (!book) return 0
    if (type==='buy') return book.sale_price||0
    if (type==='rent') return (book.rent_price_day||0)*rentDays+(book.rent_deposit||0)
    if (type==='download') return book.download_free?0:(book.download_price||0)
    return 0
  }

  const handlePay = async () => {
    setPaying(true)
    try {
      const amount = getAmount()
      if (amount===0&&type==='download') {
        await supabase.from('downloads').insert({ patron_id:user.id, listing_id:id, expires_at:new Date(Date.now()+3600000).toISOString() })
        const { getSignedUrl } = await import('../../lib/supabase')
        const url = await getSignedUrl('book-files',book.file_url,3600)
        const a=document.createElement('a'); a.href=url; a.download=`${book.title}.${book.file_format||'pdf'}`; document.body.appendChild(a); a.click(); document.body.removeChild(a)
        toast.success('Download started!'); navigate('/shelf'); return
      }
      const ref = await initiatePayment({ email:user.email, amount, metadata:{type,listing_id:id} })
      if (type==='buy') {
        await supabase.from('orders').insert({ patron_id:user.id, listing_id:id, keeper_id:book.keeper_id, type:'purchase', amount, currency:'NGN', status:'paid', paystack_ref:ref.reference })
        await supabase.from('book_listings').update({ stock:Math.max(0,(book.stock||0)-1) }).eq('id',id)
      } else if (type==='rent') {
        const { data:order } = await supabase.from('orders').insert({ patron_id:user.id, listing_id:id, keeper_id:book.keeper_id, type:'rental_deposit', amount, currency:'NGN', status:'paid', paystack_ref:ref.reference }).select().single()
        const now=new Date()
        await supabase.from('rentals').insert({ patron_id:user.id, listing_id:id, keeper_id:book.keeper_id, order_id:order.id, duration_days:rentDays, start_date:now.toISOString(), due_date:new Date(now.getTime()+rentDays*86400000).toISOString(), status:'active', deposit_amount:book.rent_deposit||0 })
      } else if (type==='download') {
        const { data:order } = await supabase.from('orders').insert({ patron_id:user.id, listing_id:id, keeper_id:book.keeper_id, type:'download', amount, currency:'NGN', status:'paid', paystack_ref:ref.reference }).select().single()
        await supabase.from('downloads').insert({ patron_id:user.id, listing_id:id, order_id:order.id, expires_at:new Date(Date.now()+3600000).toISOString() })
        const { getSignedUrl } = await import('../../lib/supabase')
        const url = await getSignedUrl('book-files',book.file_url,3600)
        const a=document.createElement('a'); a.href=url; a.download=`${book.title}.${book.file_format||'pdf'}`; document.body.appendChild(a); a.click(); document.body.removeChild(a)
      }
      toast.success(type==='rent'?'Rental confirmed!':type==='download'?'Download started!':'Purchase successful!')
      navigate('/shelf')
    } catch(err) { if(err.message!=='Payment cancelled') toast.error(err.message) }
    finally { setPaying(false) }
  }

  if (loading) return <div className="p-10 flex items-center justify-center"><div className="w-6 h-6 border-2 border-parchment-400 border-t-sienna-500 rounded-full animate-spin"/></div>
  const amount = getAmount()

  return (
    <div className="min-h-screen px-6 md:px-10 py-8 max-w-lg">
      <Link to={`/book/${id}`} className="flex items-center gap-1.5 text-xs font-sans text-ink-400 hover:text-ink-700 mb-6"><ArrowLeft size={13}/>Back to book</Link>
      <div className="mb-6"><p className="font-mono text-xs text-sienna-500 uppercase tracking-widest mb-1">Checkout</p><h1 className="font-serif text-2xl text-ink-800">{{buy:'Purchase',rent:'Rental',download:'Download'}[type]}</h1></div>
      <div className="flex gap-4 bg-parchment-50 border border-parchment-300 rounded-sm p-4 mb-6">
        <div className="w-14 h-20 flex-shrink-0 rounded-sm overflow-hidden" style={{backgroundColor:book.cover_color||'#c9b08a'}}>
          {book.cover_url&&<img src={book.cover_url} alt="" className="w-full h-full object-cover"/>}
        </div>
        <div><h2 className="font-serif text-base text-ink-800">{book.title}</h2><p className="text-xs font-sans text-ink-500">{book.author}</p>{keeper&&<p className="text-xs font-sans text-ink-400 mt-1">From {keeper.shop_name}</p>}</div>
      </div>
      {type==='rent'&&(
        <div className="mb-5">
          <label className="input-label">Rental duration</label>
          <div className="grid grid-cols-4 gap-2">
            {[7,14,21,30].map(d=><button key={d} type="button" onClick={()=>setRentDays(d)} className={`py-2 text-sm font-sans rounded-sm border transition-colors ${rentDays===d?'border-sienna-400 bg-sienna-50 text-sienna-700 font-medium':'border-parchment-300 text-ink-500 hover:border-ink-400'}`}>{d}d</button>)}
          </div>
        </div>
      )}
      <div className="bg-parchment-50 border border-parchment-300 rounded-sm p-4 mb-6 space-y-2">
        <h3 className="font-serif text-sm text-ink-700 mb-3">Order summary</h3>
        {type==='buy'&&<Row l="Book price" v={formatAmount(book.sale_price)}/>}
        {type==='rent'&&<><Row l={`Rental (${rentDays}d × ${formatAmount(book.rent_price_day)})`} v={formatAmount(book.rent_price_day*rentDays)}/>{book.rent_deposit>0&&<Row l="Refundable deposit" v={formatAmount(book.rent_deposit)}/>}</>}
        {type==='download'&&<Row l="Download" v={book.download_free?'Free':formatAmount(book.download_price)}/>}
        <div className="border-t border-parchment-300 pt-2 flex justify-between items-center">
          <span className="text-sm font-sans font-semibold text-ink-700">Total</span>
          <span className="font-serif text-lg text-ink-800">{amount===0?'Free':formatAmount(amount)}</span>
        </div>
      </div>
      <div className="flex items-start gap-2 mb-5 text-xs font-sans text-ink-400"><Lock size={12} className="mt-0.5 flex-shrink-0"/><span>Payments processed securely by Paystack. Card details never stored on Bookshelf.</span></div>
      <button onClick={handlePay} disabled={paying} className="btn-sienna w-full justify-center py-3 text-base">
        {paying?<span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"/>Processing…</span>:amount===0?<><CheckCircle size={18}/>Download free</>:`Pay ${formatAmount(amount)}`}
      </button>
      <p className="text-center text-xs font-sans text-ink-400 mt-3">By proceeding you agree to our terms of service.</p>
    </div>
  )
}

function Row({ l, v }) { return <div className="flex justify-between text-sm font-sans"><span className="text-ink-500">{l}</span><span className="text-ink-700">{v}</span></div> }

export default CheckoutPage
