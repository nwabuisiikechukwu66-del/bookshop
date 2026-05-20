// KeeperInventory.jsx
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Plus, PencilSimple, Eye, EyeSlash, Trash, BookOpen, Tag, ArrowDown } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { formatAmount } from '../../lib/paystack'
import toast from 'react-hot-toast'

export function KeeperInventory() {
  const { keeperProfile } = useAuthStore()
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const load = async () => {
    if (!keeperProfile) return
    const { data } = await supabase.from('book_listings').select('*').eq('keeper_id', keeperProfile.id).order('created_at', { ascending: false })
    setBooks(data || []); setLoading(false)
  }
  useEffect(() => { load() }, [keeperProfile])

  const toggleActive = async (book) => {
    await supabase.from('book_listings').update({ active: !book.active }).eq('id', book.id)
    setBooks(prev => prev.map(b => b.id === book.id ? { ...b, active: !b.active } : b))
    toast.success(book.active ? 'Listing hidden' : 'Listing published')
  }

  const deleteBook = async (id) => {
    if (!confirm('Remove this listing? This cannot be undone.')) return
    await supabase.from('book_listings').delete().eq('id', id)
    setBooks(prev => prev.filter(b => b.id !== id))
    toast.success('Listing removed')
  }

  const filtered = books.filter(b => b.title.toLowerCase().includes(search.toLowerCase()) || b.author.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="px-6 md:px-8 py-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div><p className="font-mono text-xs text-sienna-500 uppercase tracking-widest mb-1">Inventory</p><h1 className="font-serif text-2xl text-ink-800">Your books</h1></div>
        <Link to="/keeper/inventory/add" className="btn-sienna text-sm"><Plus size={16}/>Add book</Link>
      </div>
      <input type="text" placeholder="Search your inventory…" value={search} onChange={e => setSearch(e.target.value)} className="input-field mb-5 max-w-sm"/>
      {loading ? <div className="space-y-3">{Array.from({length:5}).map((_,i)=><div key={i} className="skeleton h-16 rounded-sm"/>)}</div> :
        filtered.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-serif text-ink-400 mb-4">{search ? 'No matches' : 'No books yet'}</p>
            {!search && <Link to="/keeper/inventory/add" className="btn-primary">Add your first book</Link>}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(b => (
              <div key={b.id} className={`flex items-center gap-4 bg-parchment-50 border rounded-sm px-4 py-3 transition-opacity ${b.active ? 'border-parchment-200' : 'border-parchment-200 opacity-60'}`}>
                <div className="w-8 h-10 flex-shrink-0 bg-parchment-200 rounded-sm overflow-hidden">
                  {b.cover_url && <img src={b.cover_url} alt="" className="w-full h-full object-cover"/>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-sans font-medium text-ink-700 truncate">{b.title}</p>
                  <p className="text-xs font-sans text-ink-400 truncate">{b.author}</p>
                </div>
                <div className="hidden sm:flex items-center gap-1.5">
                  {b.for_sale && <span className="badge badge-sale"><Tag size={10}/>{formatAmount(b.sale_price)}</span>}
                  {b.for_rent && <span className="badge badge-rent"><BookOpen size={10}/>{formatAmount(b.rent_price_day)}/d</span>}
                  {b.for_download && <span className="badge badge-download"><ArrowDown size={10}/>{b.download_free ? 'Free' : formatAmount(b.download_price)}</span>}
                </div>
                <div className="flex items-center gap-1">
                  <Link to={`/keeper/inventory/edit/${b.id}`} className="p-1.5 rounded-sm hover:bg-parchment-200 text-ink-400 hover:text-ink-700"><PencilSimple size={15}/></Link>
                  <button onClick={() => toggleActive(b)} className="p-1.5 rounded-sm hover:bg-parchment-200 text-ink-400 hover:text-ink-700">{b.active ? <Eye size={15}/> : <EyeSlash size={15}/>}</button>
                  <button onClick={() => deleteBook(b.id)} className="p-1.5 rounded-sm hover:bg-sienna-50 text-ink-300 hover:text-sienna-600"><Trash size={15}/></button>
                </div>
              </div>
            ))}
          </div>
        )
      }
    </div>
  )
}

export default KeeperInventory
