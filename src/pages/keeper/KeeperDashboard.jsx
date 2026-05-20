import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Books, ShoppingBag, ArrowsClockwise, ChatCircle, Plus, ArrowRight, TrendUp } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { formatAmount } from '../../lib/paystack'
import { format } from 'date-fns'

export default function KeeperDashboard() {
  const { keeperProfile } = useAuthStore()
  const [stats, setStats] = useState({ books:0, orders:0, rentals:0, messages:0, revenue:0 })
  const [recentOrders, setRecentOrders] = useState([])
  const [activeRentals, setActiveRentals] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!keeperProfile) return
    const load = async () => {
      const kid = keeperProfile.id
      const [{ count:books },{ data:orders },{ count:rentalsCount },{ count:messages },{ data:rentals }] = await Promise.all([
        supabase.from('book_listings').select('*',{count:'exact',head:true}).eq('keeper_id',kid).eq('active',true),
        supabase.from('orders').select('*, book_listings(title,cover_url)').eq('keeper_id',kid).eq('status','paid').order('created_at',{ascending:false}).limit(5),
        supabase.from('rentals').select('*',{count:'exact',head:true}).eq('keeper_id',kid).eq('status','active'),
        supabase.from('messages').select('*',{count:'exact',head:true}).eq('keeper_id',kid).eq('read',false),
        supabase.from('rentals').select('*, book_listings(title,cover_url), profiles(full_name)').eq('keeper_id',kid).eq('status','active').order('due_date',{ascending:true}).limit(5),
      ])
      const revenue = (orders||[]).reduce((s,o)=>s+Number(o.amount),0)
      setStats({ books:books||0, orders:orders?.length||0, rentals:rentalsCount||0, messages:messages||0, revenue })
      setRecentOrders(orders||[]); setActiveRentals(rentals||[])
      setLoading(false)
    }
    load()
  }, [keeperProfile])

  const statCards = [
    { label:'Active listings', value:stats.books, icon:Books, to:'/keeper/inventory' },
    { label:'Orders (paid)', value:stats.orders, icon:ShoppingBag, to:'/keeper/orders' },
    { label:'Active rentals', value:stats.rentals, icon:ArrowsClockwise, to:'/keeper/rentals' },
    { label:'Unread messages', value:stats.messages, icon:ChatCircle, to:'/keeper/messages' },
  ]

  return (
    <div className="px-6 md:px-8 py-6 max-w-4xl">
      <div className="flex items-start justify-between mb-7">
        <div>
          <p className="font-mono text-xs text-sienna-500 uppercase tracking-widest mb-1">Dashboard</p>
          <h1 className="font-serif text-2xl text-ink-800">{keeperProfile?.shop_name}</h1>
          {!keeperProfile?.verified && <p className="text-xs font-sans text-amber-600 mt-1 flex items-center gap-1"><span className="w-1.5 h-1.5 bg-amber-400 rounded-full inline-block"/>Verification pending — listings are live</p>}
        </div>
        <Link to="/keeper/inventory/add" className="btn-sienna text-sm"><Plus size={16}/>Add book</Link>
      </div>

      {/* Revenue */}
      <div className="bg-ink-800 rounded-sm p-5 mb-5 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5" style={{backgroundImage:'repeating-linear-gradient(0deg,transparent,transparent 27px,rgba(245,240,232,0.4) 27px,rgba(245,240,232,0.4) 28px)'}}/>
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-xs font-sans text-parchment-500 uppercase tracking-wider mb-1">Total Revenue</p>
            <p className="font-serif text-3xl text-parchment-100">{formatAmount(stats.revenue)}</p>
            <p className="text-xs font-sans text-parchment-500 mt-1">From confirmed orders</p>
          </div>
          <TrendUp size={40} className="text-parchment-600 opacity-30"/>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-7">
        {statCards.map(({ label, value, icon:Icon, to }) => (
          <Link key={label} to={to} className="book-card p-4 hover:border-parchment-400 group">
            <Icon size={20} className="text-ink-300 mb-3 group-hover:text-sienna-500 transition-colors"/>
            <p className="font-serif text-2xl text-ink-800">{loading ? '—' : value}</p>
            <p className="text-xs font-sans text-ink-400 mt-0.5">{label}</p>
          </Link>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {/* Recent orders */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-serif text-base text-ink-700">Recent orders</h2>
            <Link to="/keeper/orders" className="text-xs font-sans text-ink-400 hover:text-sienna-600 flex items-center gap-1">All<ArrowRight size={11}/></Link>
          </div>
          <div className="space-y-2">
            {loading ? Array.from({length:3}).map((_,i)=><div key={i} className="skeleton h-14 rounded-sm"/>) :
              recentOrders.length === 0 ? <p className="text-sm font-sans text-ink-400 py-4 text-center">No orders yet</p> :
              recentOrders.map(o => (
                <div key={o.id} className="flex items-center gap-3 bg-parchment-50 border border-parchment-200 rounded-sm px-3 py-2.5">
                  <div className="w-8 h-10 flex-shrink-0 bg-parchment-200 rounded-sm overflow-hidden">
                    {o.book_listings?.cover_url && <img src={o.book_listings.cover_url} alt="" className="w-full h-full object-cover"/>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-sans font-medium text-ink-700 truncate">{o.book_listings?.title}</p>
                    <p className="text-[10px] font-sans text-ink-400 capitalize">{o.type}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-sans font-semibold text-ink-700">{formatAmount(o.amount)}</p>
                    <p className="text-[10px] font-sans text-ink-400">{format(new Date(o.created_at),'dd MMM')}</p>
                  </div>
                </div>
              ))
            }
          </div>
        </div>

        {/* Active rentals */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-serif text-base text-ink-700">Active rentals</h2>
            <Link to="/keeper/rentals" className="text-xs font-sans text-ink-400 hover:text-sienna-600 flex items-center gap-1">All<ArrowRight size={11}/></Link>
          </div>
          <div className="space-y-2">
            {loading ? Array.from({length:3}).map((_,i)=><div key={i} className="skeleton h-14 rounded-sm"/>) :
              activeRentals.length === 0 ? <p className="text-sm font-sans text-ink-400 py-4 text-center">No active rentals</p> :
              activeRentals.map(r => {
                const due = new Date(r.due_date)
                const daysLeft = Math.ceil((due - Date.now()) / 86400000)
                const overdue = daysLeft < 0
                return (
                  <div key={r.id} className="flex items-center gap-3 bg-parchment-50 border border-parchment-200 rounded-sm px-3 py-2.5">
                    <div className="w-8 h-10 flex-shrink-0 bg-parchment-200 rounded-sm overflow-hidden">
                      {r.book_listings?.cover_url && <img src={r.book_listings.cover_url} alt="" className="w-full h-full object-cover"/>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-sans font-medium text-ink-700 truncate">{r.book_listings?.title}</p>
                      <p className="text-[10px] font-sans text-ink-400">{r.profiles?.full_name}</p>
                    </div>
                    <span className={`text-[10px] font-sans font-semibold px-1.5 py-0.5 rounded-sm ${overdue?'bg-sienna-100 text-sienna-700':daysLeft<=3?'bg-amber-100 text-amber-700':'bg-sage-100 text-sage-700'}`}>
                      {overdue ? `${Math.abs(daysLeft)}d overdue` : `${daysLeft}d left`}
                    </span>
                  </div>
                )
              })
            }
          </div>
        </div>
      </div>
    </div>
  )
}
