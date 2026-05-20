import { Link } from 'react-router-dom'
import { Tag, BookOpen, ArrowDown, Star } from '@phosphor-icons/react'
import { formatAmount } from '../../lib/paystack'

export default function BookCard({ book, size = 'md' }) {
  const sm = size === 'sm'
  const hue = (book.title?.charCodeAt(0) || 65) * 37 % 360
  return (
    <Link to={`/book/${book.id}`} className="block group">
      <div className="book-card w-full">
        <div className={`relative overflow-hidden ${sm ? 'h-40' : 'h-56'}`} style={{ backgroundColor: book.cover_color || `hsl(${hue},25%,72%)` }}>
          {book.cover_url
            ? <img src={book.cover_url} alt={book.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
            : <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center" style={{ background:`linear-gradient(135deg,hsl(${hue},25%,72%),hsl(${hue},20%,62%))` }}>
                <p className="font-serif text-white/90 text-sm leading-tight line-clamp-4 font-medium">{book.title}</p>
                <p className="font-mono text-white/60 text-[10px] mt-2 line-clamp-1">{book.author}</p>
              </div>
          }
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {book.for_sale && <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-sans font-semibold bg-sage-600 text-white rounded-sm"><Tag size={9}/>Sale</span>}
            {book.for_rent && <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-sans font-semibold bg-ink-700 text-parchment-100 rounded-sm"><BookOpen size={9}/>Rent</span>}
            {book.for_download && <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-sans font-semibold bg-sienna-500 text-white rounded-sm"><ArrowDown size={9}/>{book.download_free?'Free':'DL'}</span>}
          </div>
          {book.featured && <div className="absolute top-2 right-2"><Star size={14} weight="fill" className="text-amber-400" /></div>}
        </div>
        <div className={`${sm ? 'p-2' : 'p-3'}`}>
          <h3 className={`font-serif text-ink-800 leading-snug line-clamp-2 group-hover:text-sienna-700 transition-colors ${sm ? 'text-xs' : 'text-sm'}`}>{book.title}</h3>
          <p className={`font-sans text-ink-400 mt-0.5 truncate ${sm ? 'text-[10px]' : 'text-xs'}`}>{book.author}</p>
          {!sm && (
            <div className="mt-2 flex items-center justify-between">
              <div>
                {book.for_sale && book.sale_price && <span className="text-xs font-sans font-semibold text-ink-700">{formatAmount(book.sale_price)}</span>}
                {book.for_rent && book.rent_price_day && <p className="text-[10px] font-sans text-ink-400">{formatAmount(book.rent_price_day)}/day</p>}
                {book.for_download && book.download_free && <span className="text-xs font-sans font-medium text-sage-600">Free</span>}
              </div>
              {book.condition && <span className="text-[9px] font-sans uppercase tracking-wider text-ink-300 border border-parchment-300 px-1.5 py-0.5 rounded-sm">{book.condition.replace('_',' ')}</span>}
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}

export function BookCardSkeleton() {
  return (
    <div className="book-card w-full">
      <div className="skeleton h-56" />
      <div className="p-3 space-y-2">
        <div className="skeleton h-3 w-4/5 rounded" />
        <div className="skeleton h-2.5 w-3/5 rounded" />
        <div className="skeleton h-2.5 w-2/5 rounded" />
      </div>
    </div>
  )
}
