// KeeperOrders.jsx
import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { formatAmount } from '../../lib/paystack'
import { format } from 'date-fns'

export function KeeperOrders() {
  const { keeperProfile } = useAuthStore()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    if (!keeperProfile) return

    const load = async () => {
      const { data } = await supabase
        .from('orders')
        .select('*, book_listings(title,cover_url), profiles(full_name)')
        .eq('keeper_id', keeperProfile.id)
        .order('created_at', { ascending: false })

      setOrders(data || [])
      setLoading(false)
    }

    load()
  }, [keeperProfile])

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter)

  const STATUS_STYLES = {
    paid: 'bg-sage-100 text-sage-700',
    pending: 'bg-amber-100 text-amber-700',
    failed: 'bg-sienna-100 text-sienna-700',
    refunded: 'bg-parchment-200 text-ink-500',
  }

  const TYPE_LABELS = {
    purchase: 'Purchase',
    rental_deposit: 'Rental',
    download: 'Download',
  }

  return (
    <div className="px-6 md:px-8 py-6 max-w-4xl">
      <div className="mb-6">
        <p className="font-mono text-xs text-sienna-500 uppercase tracking-widest mb-1">Orders</p>
        <h1 className="font-serif text-2xl text-ink-800">Order history</h1>
      </div>

      <div className="flex gap-1 mb-5 border border-parchment-300 rounded-sm overflow-hidden w-fit">
        {['all', 'paid', 'pending', 'failed'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 text-xs font-sans font-medium capitalize transition-colors ${
              filter === f ? 'bg-ink-800 text-parchment-100' : 'text-ink-500 hover:bg-parchment-200'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton h-16 rounded-sm" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm font-sans text-ink-400 py-10 text-center">No orders found</p>
      ) : (
        <div className="space-y-2">
          {filtered.map((o) => (
            <div key={o.id} className="flex items-center gap-4 bg-parchment-50 border border-parchment-200 rounded-sm px-4 py-3">
              <div className="w-8 h-10 flex-shrink-0 bg-parchment-200 rounded-sm overflow-hidden">
                {o.book_listings?.cover_url && (
                  <img src={o.book_listings.cover_url} alt="" className="w-full h-full object-cover" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-sans font-medium text-ink-700 truncate">{o.book_listings?.title}</p>
                <p className="text-xs font-sans text-ink-400">
                  {o.profiles?.full_name} · {TYPE_LABELS[o.type]}
                </p>
              </div>

              <div className="text-right hidden sm:block">
                <p className="text-xs font-sans font-semibold text-ink-700">{formatAmount(o.amount)}</p>
                <p className="text-[10px] font-sans text-ink-400">{format(new Date(o.created_at), 'dd MMM yyyy')}</p>
              </div>

              <span className={`text-[10px] font-sans font-semibold px-2 py-0.5 rounded-sm capitalize ${STATUS_STYLES[o.status] || ''}`}>
                {o.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export { KeeperOrders as default }
