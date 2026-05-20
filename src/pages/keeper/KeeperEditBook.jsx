// KeeperEditBook.jsx
import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { CheckCircle, Upload, X } from '@phosphor-icons/react'
import { supabase, uploadFile, getPublicUrl } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

const GENRES = ['Fiction','Non-Fiction','Science','History','Biography','Philosophy','Poetry','Business','Children','Self-Help','Art','Religion','Law','Medicine','Technology','Travel','Cooking','Sports']
const CONDITIONS = [{v:'new',l:'New'},{v:'like_new',l:'Like New'},{v:'good',l:'Good'},{v:'fair',l:'Fair'},{v:'poor',l:'Poor'}]

export function KeeperEditBook() {
  const { id } = useParams(); const navigate = useNavigate()
  const { keeperProfile } = useAuthStore()
  const [loading, setLoading] = useState(false); const [fetching, setFetching] = useState(true)
  const [coverFile, setCoverFile] = useState(null); const [coverPreview, setCoverPreview] = useState(null)
  const [bookFile, setBookFile] = useState(null); const [selectedGenres, setSelectedGenres] = useState([])
  const [form, setForm] = useState(null)

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from('book_listings').select('*').eq('id', id).single()
      if (!data || data.keeper_id !== keeperProfile?.id) { navigate('/keeper/inventory'); return }
      setForm({ title:data.title||'', author:data.author||'', isbn:data.isbn||'', description:data.description||'', language:data.language||'English', published_year:data.published_year||'', publisher:data.publisher||'', pages:data.pages||'', condition:data.condition||'good', stock:data.stock||0, for_sale:data.for_sale||false, sale_price:data.sale_price||'', for_rent:data.for_rent||false, rent_price_day:data.rent_price_day||'', rent_deposit:data.rent_deposit||'', for_download:data.for_download||false, download_free:data.download_free||false, download_price:data.download_price||'', file_format:data.file_format||'pdf', active:data.active })
      setSelectedGenres(data.genre||[])
      if (data.cover_url) setCoverPreview(data.cover_url)
      setFetching(false)
    }
    if (keeperProfile) load()
  }, [id, keeperProfile])

  const set = (k,v) => setForm(f=>({...f,[k]:v}))
  const toggle = (k) => setForm(f=>({...f,[k]:!f[k]}))
  const toggleGenre = (g) => setSelectedGenres(prev=>prev.includes(g)?prev.filter(x=>x!==g):[...prev,g])

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true)
    try {
      let cover_url = undefined, file_url = undefined, file_size_mb = undefined
      if (coverFile) {
        const ext = coverFile.name.split('.').pop()
        const path = `covers/${keeperProfile.id}/${id}.${ext}`
        await uploadFile('book-covers', path, coverFile)
        cover_url = getPublicUrl('book-covers', path)
      }
      if (bookFile) {
        const ext = bookFile.name.split('.').pop()
        const path = `books/${keeperProfile.id}/${id}.${ext}`
        await uploadFile('book-files', path, bookFile)
        file_url = path; file_size_mb = +(bookFile.size/1024/1024).toFixed(2)
      }
      const updates = {
        title:form.title, author:form.author, isbn:form.isbn||null, description:form.description||null, language:form.language,
        published_year:form.published_year?parseInt(form.published_year):null, publisher:form.publisher||null, pages:form.pages?parseInt(form.pages):null,
        condition:form.condition, stock:parseInt(form.stock)||0, genre:selectedGenres.length>0?selectedGenres:null,
        for_sale:form.for_sale, sale_price:form.for_sale?parseFloat(form.sale_price):null,
        for_rent:form.for_rent, rent_price_day:form.for_rent?parseFloat(form.rent_price_day):null, rent_deposit:form.for_rent&&form.rent_deposit?parseFloat(form.rent_deposit):null,
        for_download:form.for_download, download_free:form.download_free, download_price:form.for_download&&!form.download_free?parseFloat(form.download_price):null,
        file_format:form.for_download?form.file_format:null, active:form.active, updated_at:new Date().toISOString(),
      }
      if (cover_url!==undefined) updates.cover_url = cover_url
      if (file_url!==undefined) { updates.file_url=file_url; updates.file_size_mb=file_size_mb }
      const { error } = await supabase.from('book_listings').update(updates).eq('id', id)
      if (error) throw error
      toast.success('Book updated!'); navigate('/keeper/inventory')
    } catch (err) { toast.error(err.message) }
    finally { setLoading(false) }
  }

  if (fetching || !form) return <div className="px-8 py-8 space-y-4">{Array.from({length:6}).map((_,i)=><div key={i} className="skeleton h-10 rounded-sm"/>)}</div>

  return (
    <div className="px-6 md:px-8 py-6 max-w-3xl">
      <div className="mb-6"><p className="font-mono text-xs text-sienna-500 uppercase tracking-widest mb-1">Inventory</p><h1 className="font-serif text-2xl text-ink-800">Edit book</h1></div>
      <form onSubmit={handleSubmit} className="space-y-7">
        <div>
          <h2 className="font-serif text-base text-ink-700 border-b border-parchment-300 pb-2 mb-4">Book details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[['title','Title *','text',true,true],['author','Author *','text',true,true],['isbn','ISBN'],['language','Language'],['publisher','Publisher'],['published_year','Year','number'],['pages','Pages','number']].map(([k,l,t,req,full])=>(
              <div key={k} className={full?'sm:col-span-2':''}><label className="input-label">{l}</label><input type={t||'text'} required={req} value={form[k]} onChange={e=>set(k,e.target.value)} className="input-field"/></div>
            ))}
            <div><label className="input-label">Condition</label><select value={form.condition} onChange={e=>set('condition',e.target.value)} className="input-field">{CONDITIONS.map(c=><option key={c.v} value={c.v}>{c.l}</option>)}</select></div>
            <div><label className="input-label">Stock</label><input type="number" min="0" value={form.stock} onChange={e=>set('stock',e.target.value)} className="input-field"/></div>
            <div className="sm:col-span-2"><label className="input-label">Description</label><textarea rows={4} value={form.description} onChange={e=>set('description',e.target.value)} className="input-field resize-none"/></div>
          </div>
        </div>

        <div>
          <h2 className="font-serif text-base text-ink-700 border-b border-parchment-300 pb-2 mb-4">Genres</h2>
          <div className="flex flex-wrap gap-2">{GENRES.map(g=><button key={g} type="button" onClick={()=>toggleGenre(g)} className={`px-3 py-1 text-xs font-sans rounded-sm border transition-colors ${selectedGenres.includes(g)?'border-sienna-400 bg-sienna-50 text-sienna-700':'border-parchment-300 text-ink-500 hover:border-ink-400'}`}>{g}</button>)}</div>
        </div>

        <div>
          <h2 className="font-serif text-base text-ink-700 border-b border-parchment-300 pb-2 mb-4">Cover image</h2>
          <div className="flex items-start gap-5">
            <div className="w-24 flex-shrink-0" style={{aspectRatio:'2/3'}}><div className="w-full h-full rounded-sm border border-parchment-300 overflow-hidden bg-parchment-200 flex items-center justify-center">{coverPreview?<img src={coverPreview} alt="" className="w-full h-full object-cover"/>:<Upload size={20} className="text-ink-300"/>}</div></div>
            <div>
              <label className="btn-secondary text-sm cursor-pointer"><Upload size={15}/>Change cover<input type="file" accept="image/*" onChange={e=>{const f=e.target.files[0];if(!f)return;setCoverFile(f);setCoverPreview(URL.createObjectURL(f))}} className="hidden"/></label>
              {coverFile&&<button type="button" onClick={()=>setCoverFile(null)} className="flex items-center gap-1 text-xs text-sienna-600 mt-2"><X size={12}/>Remove</button>}
            </div>
          </div>
        </div>

        <div>
          <h2 className="font-serif text-base text-ink-700 border-b border-parchment-300 pb-2 mb-4">Listing options</h2>
          {[{k:'for_sale',t:'For sale',fields:[{k:'sale_price',l:'Sale price (₦)'}]},{k:'for_rent',t:'For rent',fields:[{k:'rent_price_day',l:'Price/day (₦)'},{k:'rent_deposit',l:'Deposit (₦)'}]}].map(({k,t,fields})=>(
            <div key={k} className={`border rounded-sm p-4 mb-3 transition-colors ${form[k]?'border-sienna-300 bg-sienna-50/30':'border-parchment-300'}`}>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form[k]} onChange={()=>toggle(k)} className="accent-sienna-500"/><span className="text-sm font-sans font-medium text-ink-700">{t}</span></label>
              {form[k]&&<div className="grid grid-cols-2 gap-3 mt-3">{fields.map(f=><div key={f.k}><label className="input-label">{f.l}</label><input type="number" value={form[f.k]} onChange={e=>set(f.k,e.target.value)} className="input-field" min="0"/></div>)}</div>}
            </div>
          ))}
          <div className={`border rounded-sm p-4 mb-3 transition-colors ${form.for_download?'border-sienna-300 bg-sienna-50/30':'border-parchment-300'}`}>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.for_download} onChange={()=>toggle('for_download')} className="accent-sienna-500"/><span className="text-sm font-sans font-medium text-ink-700">Digital download</span></label>
            {form.for_download&&<div className="mt-3 space-y-3">
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.download_free} onChange={()=>toggle('download_free')} className="accent-sage-500"/><span className="text-sm font-sans text-ink-600">Free download</span></label>
              {!form.download_free&&<div><label className="input-label">Download price (₦)</label><input type="number" value={form.download_price} onChange={e=>set('download_price',e.target.value)} className="input-field" min="0"/></div>}
              <div><label className="input-label">Upload new file (optional)</label><label className="btn-secondary text-sm cursor-pointer inline-flex"><Upload size={15}/>{bookFile?bookFile.name:'Choose file'}<input type="file" accept=".pdf,.epub,.mobi" onChange={e=>setBookFile(e.target.files[0]||null)} className="hidden"/></label></div>
            </div>}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.active} onChange={()=>toggle('active')} className="accent-sage-500"/><span className="text-sm font-sans text-ink-600">Listing is published and visible</span></label>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={()=>navigate('/keeper/inventory')} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">{loading?'Saving…':<><CheckCircle size={16}/>Save changes</>}</button>
        </div>
      </form>
    </div>
  )
}

export default KeeperEditBook
