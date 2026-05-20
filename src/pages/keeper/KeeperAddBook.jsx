import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, X, CheckCircle } from '@phosphor-icons/react'
import { supabase, uploadFile, getPublicUrl } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

const GENRES = ['Fiction','Non-Fiction','Science','History','Biography','Philosophy','Poetry','Business','Children','Self-Help','Art','Religion','Law','Medicine','Technology','Travel','Cooking','Sports']
const CONDITIONS = [{v:'new',l:'New'},{v:'like_new',l:'Like New'},{v:'good',l:'Good'},{v:'fair',l:'Fair'},{v:'poor',l:'Poor'}]
const FORMATS = [{v:'pdf',l:'PDF'},{v:'epub',l:'ePub'},{v:'mobi',l:'Mobi'}]

export default function KeeperAddBook() {
  const { keeperProfile } = useAuthStore()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [coverFile, setCoverFile] = useState(null)
  const [coverPreview, setCoverPreview] = useState(null)
  const [bookFile, setBookFile] = useState(null)
  const [selectedGenres, setSelectedGenres] = useState([])
  const [form, setForm] = useState({
    title:'', author:'', isbn:'', description:'', language:'English',
    published_year:'', publisher:'', pages:'', condition:'good', stock:1,
    for_sale:false, sale_price:'', for_rent:false, rent_price_day:'', rent_deposit:'',
    for_download:false, download_free:false, download_price:'', file_format:'pdf',
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const toggle = (k) => setForm(f => ({ ...f, [k]: !f[k] }))
  const toggleGenre = (g) => setSelectedGenres(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title || !form.author) { toast.error('Title and author are required'); return }
    if (!form.for_sale && !form.for_rent && !form.for_download) { toast.error('Select at least one listing type'); return }
    setLoading(true)
    try {
      let cover_url = null, file_url = null, file_size_mb = null
      if (coverFile) {
        const ext = coverFile.name.split('.').pop()
        const path = `covers/${keeperProfile.id}/${Date.now()}.${ext}`
        await uploadFile('book-covers', path, coverFile, { contentType: coverFile.type })
        cover_url = getPublicUrl('book-covers', path)
      }
      if (bookFile && form.for_download) {
        const ext = bookFile.name.split('.').pop()
        const path = `books/${keeperProfile.id}/${Date.now()}.${ext}`
        await uploadFile('book-files', path, bookFile, { contentType: bookFile.type })
        file_url = path
        file_size_mb = +(bookFile.size / 1024 / 1024).toFixed(2)
      }
      const { error } = await supabase.from('book_listings').insert({
        keeper_id: keeperProfile.id, title: form.title, author: form.author,
        isbn: form.isbn||null, description: form.description||null, language: form.language,
        published_year: form.published_year?parseInt(form.published_year):null,
        publisher: form.publisher||null, pages: form.pages?parseInt(form.pages):null,
        condition: form.condition, stock: parseInt(form.stock)||0,
        genre: selectedGenres.length>0?selectedGenres:null, cover_url,
        for_sale: form.for_sale, sale_price: form.for_sale?parseFloat(form.sale_price):null,
        for_rent: form.for_rent, rent_price_day: form.for_rent?parseFloat(form.rent_price_day):null,
        rent_deposit: form.for_rent&&form.rent_deposit?parseFloat(form.rent_deposit):null,
        for_download: form.for_download, download_free: form.for_download?form.download_free:false,
        download_price: form.for_download&&!form.download_free?parseFloat(form.download_price):null,
        file_url, file_size_mb, file_format: form.for_download?form.file_format:null, active: true,
      })
      if (error) throw error
      toast.success('Book listed successfully!')
      navigate('/keeper/inventory')
    } catch (err) { toast.error(err.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="px-6 md:px-8 py-6 max-w-3xl">
      <div className="mb-6"><p className="font-mono text-xs text-sienna-500 uppercase tracking-widest mb-1">Inventory</p><h1 className="font-serif text-2xl text-ink-800">Add a book</h1></div>
      <form onSubmit={handleSubmit} className="space-y-7">
        <Sec title="Book details">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[['title','Title *','text',true,true],['author','Author *','text',true,true],['isbn','ISBN','text'],['language','Language','text'],['publisher','Publisher','text'],['published_year','Year','number'],['pages','Pages','number']].map(([k,l,t,req,full]) => (
              <div key={k} className={full?'sm:col-span-2':''}>
                <label className="input-label">{l}</label>
                <input type={t||'text'} required={req} value={form[k]} onChange={e=>set(k,e.target.value)} className="input-field"/>
              </div>
            ))}
            <div><label className="input-label">Condition</label><select value={form.condition} onChange={e=>set('condition',e.target.value)} className="input-field">{CONDITIONS.map(c=><option key={c.v} value={c.v}>{c.l}</option>)}</select></div>
            <div><label className="input-label">Stock</label><input type="number" min="0" value={form.stock} onChange={e=>set('stock',e.target.value)} className="input-field"/></div>
            <div className="sm:col-span-2"><label className="input-label">Description</label><textarea rows={4} value={form.description} onChange={e=>set('description',e.target.value)} className="input-field resize-none" placeholder="A brief synopsis…"/></div>
          </div>
        </Sec>

        <Sec title="Genres">
          <div className="flex flex-wrap gap-2">
            {GENRES.map(g=><button key={g} type="button" onClick={()=>toggleGenre(g)} className={`px-3 py-1 text-xs font-sans rounded-sm border transition-colors ${selectedGenres.includes(g)?'border-sienna-400 bg-sienna-50 text-sienna-700':'border-parchment-300 text-ink-500 hover:border-ink-400'}`}>{g}</button>)}
          </div>
        </Sec>

        <Sec title="Cover image">
          <div className="flex items-start gap-5">
            <div className="w-24 flex-shrink-0" style={{aspectRatio:'2/3'}}>
              <div className="w-full h-full rounded-sm border border-parchment-300 overflow-hidden bg-parchment-200 flex items-center justify-center">
                {coverPreview?<img src={coverPreview} alt="" className="w-full h-full object-cover"/>:<Upload size={20} className="text-ink-300"/>}
              </div>
            </div>
            <div>
              <label className="btn-secondary text-sm cursor-pointer"><Upload size={15}/>Upload cover<input type="file" accept="image/*" onChange={e=>{const f=e.target.files[0];if(!f)return;setCoverFile(f);setCoverPreview(URL.createObjectURL(f))}} className="hidden"/></label>
              <p className="text-xs font-sans text-ink-400 mt-2 leading-relaxed">JPEG or PNG recommended. If no cover is uploaded, one will be auto-generated.</p>
              {coverFile&&<button type="button" onClick={()=>{setCoverFile(null);setCoverPreview(null)}} className="flex items-center gap-1 text-xs text-sienna-600 mt-2"><X size={12}/>Remove</button>}
            </div>
          </div>
        </Sec>

        <Sec title="How will this book be listed?">
          <p className="text-xs font-sans text-ink-400 mb-4">Select all that apply.</p>
          <Toggle active={form.for_sale} onToggle={()=>toggle('for_sale')} title="For sale" desc="Readers can purchase this book outright.">
            {form.for_sale&&<div className="grid grid-cols-2 gap-3 mt-3">
              <div><label className="input-label">Sale price (₦)</label><input type="number" required={form.for_sale} value={form.sale_price} onChange={e=>set('sale_price',e.target.value)} className="input-field" min="0"/></div>
              <div><label className="input-label">Stock</label><input type="number" value={form.stock} onChange={e=>set('stock',e.target.value)} className="input-field" min="0"/></div>
            </div>}
          </Toggle>
          <Toggle active={form.for_rent} onToggle={()=>toggle('for_rent')} title="For rent" desc="Readers pay per day + refundable deposit.">
            {form.for_rent&&<div className="grid grid-cols-2 gap-3 mt-3">
              <div><label className="input-label">Price per day (₦)</label><input type="number" required={form.for_rent} value={form.rent_price_day} onChange={e=>set('rent_price_day',e.target.value)} className="input-field" min="0"/></div>
              <div><label className="input-label">Deposit (₦)</label><input type="number" value={form.rent_deposit} onChange={e=>set('rent_deposit',e.target.value)} className="input-field" min="0"/></div>
            </div>}
          </Toggle>
          <Toggle active={form.for_download} onToggle={()=>toggle('for_download')} title="Digital download" desc="Readers can download the digital version.">
            {form.for_download&&<div className="space-y-3 mt-3">
              <label className="flex items-center gap-2.5 cursor-pointer"><input type="checkbox" checked={form.download_free} onChange={()=>toggle('download_free')} className="accent-sage-500"/><span className="text-sm font-sans text-ink-600">Make this download free</span></label>
              {!form.download_free&&<div><label className="input-label">Download price (₦)</label><input type="number" required={form.for_download&&!form.download_free} value={form.download_price} onChange={e=>set('download_price',e.target.value)} className="input-field" min="0"/></div>}
              <div><label className="input-label">File format</label><select value={form.file_format} onChange={e=>set('file_format',e.target.value)} className="input-field">{FORMATS.map(f=><option key={f.v} value={f.v}>{f.l}</option>)}</select></div>
              <div><label className="input-label">Upload book file</label><label className="btn-secondary text-sm cursor-pointer inline-flex"><Upload size={15}/>{bookFile?bookFile.name:'Upload PDF / ePub'}<input type="file" accept=".pdf,.epub,.mobi" onChange={e=>setBookFile(e.target.files[0]||null)} className="hidden"/></label>{bookFile&&<button type="button" onClick={()=>setBookFile(null)} className="flex items-center gap-1 text-xs text-sienna-600 mt-2"><X size={12}/>Remove</button>}</div>
            </div>}
          </Toggle>
        </Sec>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={()=>navigate('/keeper/inventory')} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading?<span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-parchment-400 border-t-transparent rounded-full animate-spin"/>Publishing…</span>:<><CheckCircle size={16}/>Publish listing</>}
          </button>
        </div>
      </form>
    </div>
  )
}

function Sec({ title, children }) {
  return <div><h2 className="font-serif text-base text-ink-700 border-b border-parchment-300 pb-2 mb-4">{title}</h2>{children}</div>
}

function Toggle({ active, onToggle, title, desc, children }) {
  return (
    <div className={`border rounded-sm p-4 mb-3 transition-colors ${active?'border-sienna-300 bg-sienna-50/30':'border-parchment-300 bg-parchment-50'}`}>
      <label className="flex items-start gap-3 cursor-pointer"><input type="checkbox" checked={active} onChange={onToggle} className="accent-sienna-500 mt-0.5"/><div><p className="text-sm font-sans font-medium text-ink-700">{title}</p><p className="text-xs font-sans text-ink-400">{desc}</p></div></label>
      {children}
    </div>
  )
}
