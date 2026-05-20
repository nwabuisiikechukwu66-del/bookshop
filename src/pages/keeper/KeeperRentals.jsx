import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { formatAmount } from '../../lib/paystack'
import { format } from 'date-fns'
import { CheckCircle } from '@phosphor-icons/react'
import toast from 'react-hot-toast'

export default function KeeperRentals() {
  const { keeperProfile } = useAuthStore()
  const [rentals, setRentals] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('active')

  const load = async () => {
    if (!keeperProfile) return
    let q = supabase.from('rentals')
      .select('*, book_listings(title,cover_url), profiles(full_name,phone)')
      .eq('keeper_id', keeperProfile.id)
      .order('due_date', { ascending: true })
    if (filter !== 'all') q = q.eq('status', filter)
    const { data } = await q
    setRentals(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [keeperProfile, filter])

  const markReturned = async (rental) => {
    await supabase.from('rentals').update({ status: 'returned', returned_at: new Date().toISOString(), deposit_status: 'returned' }).eq('id', rental.id)
    toast.success('Marked as returned')
    load()
  }

  const STATUS_STYLES = { active:'bg-sage-100 text-sage-700', overdue:'bg-sienna-100 text-sienna-700', returned:'bg-parchment-200 text-ink-500', pending:'bg-amber-100 text-amber-700' }

  return (
    <div className="px-6 md:px-8 py-6 max-w-4xl">
      <div className="mb-6">
        <p className="font-mono text-xs text-sienna-500 uppercase tracking-widest mb-1">Rentals</p>
        <h1 className="font-serif text-2xl text-ink-800">Rental tracker</h1>
      </div>

      <div className="flex gap-1 mb-5 border border-parchment-300 rounded-sm overflow-hidden w-fit">
        {['active','overdue','returned','all'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 text-xs font-sans font-medium capitalize transition-colors ${filter===f?'bg-ink-800 text-parchment-100':'text-ink-500 hover:bg-parchment-200'}`}>{f}</button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">{Array.from({length:4}).map((_,i)=><div key={i} className="skeleton h-16 rounded-sm"/>)}</div>
      ) : rentals.length === 0 ? (
        <p className="text-sm font-sans text-ink-400 py-10 text-center">No rentals found</p>
      ) : (
        <div className="space-y-2">
          {rentals.map(r => {
            const due = new Date(r.due_date)
            const daysLeft = Math.ceil((due - Date.now()) / 86400000)
            const overdue = daysLeft < 0 && r.status === 'active'
            return (
              <div key={r.id} className="flex items-center gap-4 bg-parchment-50 border border-parchment-200 rounded-sm px-4 py-3">
                <div className="w-8 h-10 flex-shrink-0 bg-parchment-200 rounded-sm overflow-hidden">
                  {r.book_listings?.cover_url && <img src={r.book_listings.cover_url} alt="" className="w-full h-full object-cover"/>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-sans font-medium text-ink-700 truncate">{r.book_listings?.title}</p>
                  <p className="text-xs font-sans text-ink-400">{r.profiles?.full_name}</p>
                  {r.profiles?.phone && <p className="text-[10px] font-sans text-ink-400">{r.profiles.phone}</p>}
                </div>
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-sans text-ink-500">Due {format(due,'dd MMM')}</p>
                  {r.deposit_amount > 0 && <p className="text-[10px] font-sans text-ink-400">Dep. {formatAmount(r.deposit_amount)}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-sans font-semibold px-2 py-0.5 rounded-sm capitalize ${overdue?STATUS_STYLES['overdue']:STATUS_STYLES[r.status]||''}`}>
                    {overdue ? 'Overdue' : r.status}
                  </span>
                  {(r.status === 'active' || overdue) && (
                    <button onClick={() => markReturned(r)} className="p-1 rounded-sm hover:bg-sage-50 text-ink-300 hover:text-sage-600 transition-colors" title="Mark returned">
                      <CheckCircle size={16}/>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
