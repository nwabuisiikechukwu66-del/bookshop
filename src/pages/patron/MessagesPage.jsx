import { useState, useEffect, useRef } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { PaperPlaneRight, ChatCircle, BookOpen } from '@phosphor-icons/react'
import { format, isToday, isYesterday } from 'date-fns'

function fmtTime(ts) {
  const d = new Date(ts)
  if (isToday(d)) return format(d, 'HH:mm')
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'dd MMM')
}

export default function MessagesPage() {
  const { user } = useAuthStore()
  const [searchParams] = useSearchParams()
  const initKeeperId = searchParams.get('keeper')
  const initBookId = searchParams.get('book')
  const [threads, setThreads] = useState([])
  const [activeKeeper, setActiveKeeper] = useState(null)
  const [activeBook, setActiveBook] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const bottomRef = useRef(null)

  const loadThreads = async () => {
    const { data } = await supabase
      .from('messages')
      .select('*, keeper_profiles(id,shop_name,logo_url), book_listings(title)')
      .eq('sender_id', user.id)
      .order('sent_at', { ascending: false })
    const seen = new Map()
    for (const msg of (data || [])) { if (!seen.has(msg.keeper_id)) seen.set(msg.keeper_id, msg) }
    setThreads([...seen.values()])
    setLoading(false)
  }

  const loadMessages = async (keeperId) => {
    const { data } = await supabase
      .from('messages')
      .select('*, book_listings(title)')
      .eq('sender_id', user.id)
      .eq('keeper_id', keeperId)
      .order('sent_at', { ascending: true })
    setMessages(data || [])
  }

  useEffect(() => {
    if (!user) return
    const init = async () => {
      await loadThreads()
      if (initKeeperId) {
        const { data: k } = await supabase.from('keeper_profiles').select('*').eq('id', initKeeperId).single()
        setActiveKeeper(k)
        if (initBookId) {
          const { data: b } = await supabase.from('book_listings').select('*').eq('id', initBookId).single()
          setActiveBook(b)
        }
        await loadMessages(initKeeperId)
      }
    }
    init()
  }, [user])

  useEffect(() => {
    if (!activeKeeper || !user) return
    loadMessages(activeKeeper.id)
    const channel = supabase
      .channel(`patron-${user.id}-${activeKeeper.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `keeper_id=eq.${activeKeeper.id}` },
        (payload) => { setMessages(prev => [...prev, payload.new]) })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [activeKeeper])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const sendMessage = async () => {
    if (!input.trim() || !activeKeeper) return
    const body = input.trim(); setInput('')
    await supabase.from('messages').insert({ sender_id: user.id, keeper_id: activeKeeper.id, listing_id: activeBook?.id || null, body })
    loadThreads()
  }

  const selectKeeper = async (thread) => {
    const { data: k } = await supabase.from('keeper_profiles').select('*').eq('id', thread.keeper_id).single()
    setActiveKeeper(k); setActiveBook(thread.book_listings || null)
    await loadMessages(thread.keeper_id)
  }

  return (
    <div className="flex h-[calc(100vh-112px)] md:h-screen overflow-hidden">
      {/* Thread list */}
      <div className={`w-full md:w-72 border-r border-parchment-300 bg-parchment-50 flex flex-col ${activeKeeper ? 'hidden md:flex' : 'flex'}`}>
        <div className="px-4 py-4 border-b border-parchment-200">
          <h1 className="font-serif text-lg text-ink-800">Messages</h1>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <div className="skeleton w-9 h-9 rounded-sm flex-shrink-0" />
                  <div className="flex-1 space-y-1.5"><div className="skeleton h-3 w-3/4 rounded" /><div className="skeleton h-2.5 w-full rounded" /></div>
                </div>
              ))}
            </div>
          ) : threads.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full px-6 py-10 text-center">
              <ChatCircle size={32} className="text-ink-300 mb-3" />
              <p className="font-serif text-sm text-ink-500">No conversations yet</p>
              <p className="text-xs font-sans text-ink-400 mt-1">Start a conversation from any book page.</p>
            </div>
          ) : (
            threads.map(thread => {
              const isActive = activeKeeper?.id === thread.keeper_id
              return (
                <button key={thread.keeper_id} onClick={() => selectKeeper(thread)}
                  className={`w-full flex items-start gap-3 px-4 py-3 text-left border-b border-parchment-200 hover:bg-parchment-100 transition-colors ${isActive ? 'bg-parchment-200' : ''}`}>
                  <div className="w-9 h-9 rounded-sm flex-shrink-0 bg-parchment-300 overflow-hidden flex items-center justify-center text-sm font-serif text-ink-600">
                    {thread.keeper_profiles?.logo_url
                      ? <img src={thread.keeper_profiles.logo_url} alt="" className="w-full h-full object-cover" />
                      : thread.keeper_profiles?.shop_name?.[0] || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-sm font-sans font-medium text-ink-700 truncate">{thread.keeper_profiles?.shop_name}</p>
                      <span className="text-[10px] font-sans text-ink-400 flex-shrink-0">{fmtTime(thread.sent_at)}</span>
                    </div>
                    {thread.book_listings && (
                      <p className="text-[10px] font-sans text-sienna-500 flex items-center gap-1 truncate">
                        <BookOpen size={9} />{thread.book_listings.title}
                      </p>
                    )}
                    <p className="text-xs font-sans text-ink-400 truncate mt-0.5">{thread.body}</p>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>

      {/* Chat pane */}
      {activeKeeper ? (
        <div className="flex-1 flex flex-col bg-parchment-100">
          <div className="flex items-center gap-3 px-5 py-3 bg-parchment-50 border-b border-parchment-300">
            <button onClick={() => setActiveKeeper(null)} className="md:hidden p-1 text-ink-400 hover:text-ink-700">←</button>
            <div className="w-8 h-8 rounded-sm bg-parchment-300 overflow-hidden flex items-center justify-center text-sm font-serif text-ink-600 flex-shrink-0">
              {activeKeeper.logo_url ? <img src={activeKeeper.logo_url} alt="" className="w-full h-full object-cover" /> : activeKeeper.shop_name?.[0]}
            </div>
            <div>
              <Link to={`/library/${activeKeeper.id}`} className="text-sm font-sans font-medium text-ink-700 hover:text-sienna-700">{activeKeeper.shop_name}</Link>
              {activeBook && <p className="text-[10px] font-sans text-sienna-500 flex items-center gap-1"><BookOpen size={9} />{activeBook.title}</p>}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-3">
            {messages.length === 0 && (
              <div className="text-center py-8">
                <p className="text-sm font-sans text-ink-400">Start the conversation</p>
                {activeBook && <p className="text-xs font-sans text-ink-400 mt-1">Asking about: <em>{activeBook.title}</em></p>}
              </div>
            )}
            {messages.map(msg => {
              const isMe = msg.sender_id === user.id
              return (
                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={isMe ? 'chat-bubble-patron' : 'chat-bubble-keeper'}>
                    {!isMe && msg.book_listings && <p className="text-[10px] text-ink-400 mb-1 flex items-center gap-1"><BookOpen size={9} />{msg.book_listings.title}</p>}
                    <p className="text-sm font-sans leading-relaxed">{msg.body}</p>
                    <p className={`text-[10px] mt-1 ${isMe ? 'text-parchment-400' : 'text-ink-400'}`}>{format(new Date(msg.sent_at), 'HH:mm')}</p>
                  </div>
                </div>
              )
            })}
            <div ref={bottomRef} />
          </div>

          <div className="px-5 py-3 bg-parchment-50 border-t border-parchment-300">
            <div className="flex gap-2">
              <input type="text" value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
                placeholder={`Message ${activeKeeper.shop_name}…`}
                className="input-field flex-1 py-2 text-sm" />
              <button onClick={sendMessage} disabled={!input.trim()} className="btn-primary px-3 py-2">
                <PaperPlaneRight size={16} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center">
          <div className="text-center">
            <ChatCircle size={40} className="text-ink-200 mx-auto mb-3" />
            <p className="font-serif text-ink-400">Select a conversation</p>
          </div>
        </div>
      )}
    </div>
  )
}
