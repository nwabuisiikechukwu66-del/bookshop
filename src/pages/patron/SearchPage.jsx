import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MagnifyingGlass, SlidersHorizontal, X } from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import BookCard, { BookCardSkeleton } from '../../components/book/BookCard'

const GENRES = ['Fiction','Non-Fiction','Science','History','Biography','Philosophy','Poetry','Business','Children','Self-Help','Art','Religion']
const CONDITIONS = [{v:'new',l:'New'},{v:'like_new',l:'Like New'},{v:'good',l:'Good'},{v:'fair',l:'Fair'}]
const SORTS = [{v:'newest',l:'Newest'},{v:'price_asc',l:'Price ↑'},{v:'price_desc',l:'Price ↓'}]
const PAGE_SIZE = 24

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const q = searchParams.get('q')||''
  const genre = searchParams.get('genre')||''
  const type = searchParams.get('type')||''
  const condition = searchParams.get('condition')||''
  const sort = searchParams.get('sort')||'newest'
  const minPrice = searchParams.get('minPrice')||''
  const maxPrice = searchParams.get('maxPrice')||''
  const activeFilters = [genre,type,condition,minPrice,maxPrice].filter(Boolean).length

  const setParam = (k,v) => { const n=new URLSearchParams(searchParams); v?n.set(k,v):n.delete(k); n.delete('page'); setSearchParams(n); setPage(0) }
  const clearFilters = () => { setSearchParams(q?{q}:{}); setPage(0) }

  const fetchBooks = useCallback(async () => {
    setLoading(true)
    let qry = supabase.from('book_listings').select('*',{count:'exact'}).eq('active',true)
    if (q) qry = qry.textSearch('search_vector',q,{type:'websearch'})
    if (genre) qry = qry.contains('genre',[genre])
    if (condition) qry = qry.eq('condition',condition)
    if (type==='sale') qry = qry.eq('for_sale',true)
    if (type==='rent') qry = qry.eq('for_rent',true)
    if (type==='download') qry = qry.eq('for_download',true)
    if (minPrice) qry = qry.gte('sale_price',parseFloat(minPrice))
    if (maxPrice) qry = qry.lte('sale_price',parseFloat(maxPrice))
    if (sort==='newest') qry = qry.order('created_at',{ascending:false})
    else if (sort==='price_asc') qry = qry.order('sale_price',{ascending:true})
    else if (sort==='price_desc') qry = qry.order('sale_price',{ascending:false})
    qry = qry.range(page*PAGE_SIZE,(page+1)*PAGE_SIZE-1)
    const { data, count } = await qry
    setBooks(page===0 ? (data||[]) : prev=>[...prev,...(data||[])])
    setTotal(count||0)
    setLoading(false)
  }, [q,genre,type,condition,sort,minPrice,maxPrice,page])

  useEffect(() => { fetchBooks() }, [fetchBooks])

  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <div className="sticky top-0 z-10 bg-parchment-50 border-b border-parchment-300 px-6 py-3 md:px-10">
        <div className="flex gap-3 max-w-3xl">
          <div className="flex-1 relative">
            <MagnifyingGlass size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"/>
            <input type="text" defaultValue={q}
              onKeyDown={e=>{if(e.key==='Enter')setParam('q',e.target.value)}}
              onBlur={e=>setParam('q',e.target.value)}
              placeholder="Search books, authors…" className="input-field pl-9 text-sm py-2"/>
          </div>
          <button onClick={()=>setFiltersOpen(o=>!o)} className={`btn-secondary text-sm py-2 relative ${filtersOpen?'border-sienna-400 text-sienna-700':''}`}>
            <SlidersHorizontal size={15}/>Filters
            {activeFilters>0&&<span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-sienna-500 text-white text-[9px] rounded-full flex items-center justify-center">{activeFilters}</span>}
          </button>
          <select value={sort} onChange={e=>setParam('sort',e.target.value)} className="input-field text-sm py-2 w-auto pr-8 cursor-pointer">
            {SORTS.map(s=><option key={s.v} value={s.v}>{s.l}</option>)}
          </select>
        </div>
      </div>

      <div className="flex">
        {/* Filters panel */}
        {filtersOpen && (
          <aside className="hidden md:block w-56 flex-shrink-0 border-r border-parchment-300 bg-parchment-50 min-h-screen p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-sm text-ink-700">Filters</h3>
              {activeFilters>0&&<button onClick={clearFilters} className="text-xs font-sans text-sienna-600 hover:underline">Clear</button>}
            </div>
            <div className="space-y-5">
              <div>
                <p className="input-label mb-2">Available for</p>
                {[{v:'sale',l:'Purchase'},{v:'rent',l:'Rent'},{v:'download',l:'Download'}].map(o=>(
                  <label key={o.v} className="flex items-center gap-2 mb-1.5 cursor-pointer">
                    <input type="radio" name="type" checked={type===o.v} onChange={()=>setParam('type',type===o.v?'':o.v)} className="accent-sienna-500"/>
                    <span className="text-sm font-sans text-ink-600">{o.l}</span>
                  </label>
                ))}
              </div>
              <div>
                <p className="input-label mb-2">Genre</p>
                {GENRES.map(g=>(
                  <button key={g} onClick={()=>setParam('genre',genre===g?'':g)}
                    className={`block w-full text-left text-sm font-sans px-2 py-1 rounded-sm transition-colors ${genre===g?'bg-parchment-200 text-sienna-700 font-medium':'text-ink-500 hover:text-ink-800'}`}>{g}</button>
                ))}
              </div>
              <div>
                <p className="input-label mb-2">Condition</p>
                <div className="flex flex-wrap gap-1.5">
                  {CONDITIONS.map(c=>(
                    <button key={c.v} onClick={()=>setParam('condition',condition===c.v?'':c.v)}
                      className={`px-2 py-0.5 text-xs font-sans rounded-sm border transition-colors ${condition===c.v?'border-sienna-400 bg-sienna-50 text-sienna-700':'border-parchment-300 text-ink-500'}`}>{c.l}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="input-label mb-2">Price (₦)</p>
                <div className="flex gap-2">
                  <input type="number" placeholder="Min" defaultValue={minPrice} onBlur={e=>setParam('minPrice',e.target.value)} className="input-field text-sm py-1.5"/>
                  <input type="number" placeholder="Max" defaultValue={maxPrice} onBlur={e=>setParam('maxPrice',e.target.value)} className="input-field text-sm py-1.5"/>
                </div>
              </div>
            </div>
          </aside>
        )}

        <div className="flex-1 px-6 md:px-10 py-6">
          <div className="flex items-center justify-between mb-5">
            <p className="font-sans text-sm text-ink-500">
              {loading&&page===0?'Searching…':`${total.toLocaleString()} book${total!==1?'s':''}`}
              {q&&<span className="ml-1 text-ink-700 font-medium">for "{q}"</span>}
            </p>
            {activeFilters>0&&<button onClick={clearFilters} className="flex items-center gap-1 text-xs font-sans text-sienna-600"><X size={12}/>Clear filters</button>}
          </div>

          {/* Active chips */}
          {activeFilters>0&&(
            <div className="flex flex-wrap gap-2 mb-5">
              {genre&&<Chip label={genre} onRemove={()=>setParam('genre','')}/>}
              {type&&<Chip label={type} onRemove={()=>setParam('type','')}/>}
              {condition&&<Chip label={condition} onRemove={()=>setParam('condition','')}/>}
              {(minPrice||maxPrice)&&<Chip label={`₦${minPrice||0}–₦${maxPrice||'∞'}`} onRemove={()=>{setParam('minPrice','');setParam('maxPrice','')}}/>}
            </div>
          )}

          {/* Mobile filters */}
          <div className="md:hidden mb-4">
            {filtersOpen&&(
              <div className="p-4 bg-parchment-50 border border-parchment-300 rounded-sm mb-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="input-label mb-1">Type</p>
                    {[{v:'sale',l:'Sale'},{v:'rent',l:'Rent'},{v:'download',l:'Download'}].map(o=>(
                      <label key={o.v} className="flex items-center gap-2 mb-1 cursor-pointer">
                        <input type="radio" name="type" checked={type===o.v} onChange={()=>setParam('type',type===o.v?'':o.v)} className="accent-sienna-500"/>
                        <span className="text-sm font-sans text-ink-600">{o.l}</span>
                      </label>
                    ))}
                  </div>
                  <div>
                    <p className="input-label mb-1">Genre</p>
                    <select value={genre} onChange={e=>setParam('genre',e.target.value)} className="input-field text-xs py-1">
                      <option value="">All</option>
                      {GENRES.map(g=><option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          {loading&&page===0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {Array.from({length:12}).map((_,i)=><BookCardSkeleton key={i}/>)}
            </div>
          ) : books.length===0 ? (
            <div className="py-20 text-center">
              <MagnifyingGlass size={32} className="text-ink-300 mx-auto mb-3"/>
              <h3 className="font-serif text-lg text-ink-600 mb-2">No books found</h3>
              <p className="font-sans text-sm text-ink-400">{q?`Nothing matched "${q}". Try different keywords.`:'Try adjusting your filters.'}</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {books.map(b=><BookCard key={b.id} book={b}/>)}
              </div>
              {books.length<total&&(
                <div className="mt-8 text-center">
                  <button onClick={()=>setPage(p=>p+1)} disabled={loading} className="btn-secondary">
                    {loading?'Loading…':'Load more'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Chip({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-sans bg-parchment-200 text-ink-600 rounded-sm border border-parchment-300">
      {label}<button onClick={onRemove} className="hover:text-sienna-600"><X size={11}/></button>
    </span>
  )
}
