import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { PaperPlaneRight, ChatCircle, BookOpen } from '@phosphor-icons/react'
import { format, isToday, isYesterday } from 'date-fns'

function fmtTime(ts) {
  const d = new Date(ts)
  if (isToday(d)) return format(d,'HH:mm')
  if (isYesterday(d)) return 'Yesterday'
  return format(d,'dd MMM')
}

export default function KeeperMessages() {
  const { keeperProfile, user } = useAuthStore()
  const [threads, setThreads] = useState([])
  const [activeThread, setActiveThread] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const bottomRef = useRef(null)

  const loadThreads = async () => {
    if (!keeperProfile) return
    const { data } = await supabase
      .from('messages')
      .select('*, profiles!sender_id(id,full_name,avatar_url), book_listings(title)')
      .eq('keeper_id', keeperProfile.id)
      .order('sent_at', { ascending: false })
    const seen = new Map()
    for (const msg of (data||[])) { if (!seen.has(msg.sender_id)) seen.set(msg.sender_id, msg) }
    setThreads([...seen.values()])
    setLoading(false)
  }

  const loadMessages = async (senderId) => {
    const { data } = await supabase
      .from('messages')
      .select('*, profiles!sender_id(id,full_name), book_listings(title)')
      .eq('keeper_id', keeperProfile.id)
      .eq('sender_id', senderId)
      .order('sent_at', { ascending: true })
    setMessages(data||[])
    await supabase.from('messages').update({ read: true }).eq('keeper_id', keeperProfile.id).eq('sender_id', senderId).eq('read', false)
  }

  useEffect(() => { loadThreads() }, [keeperProfile])

  useEffect(() => {
    if (!activeThread || !keeperProfile) return
    loadMessages(activeThread.sender_id)
    const channel = supabase
      .channel(`keeper-msgs-${keeperProfile.id}-${activeThread.sender_id}`)
      .on('postgres_changes', { event:'INSERT', schema:'public', table:'messages', filter:`keeper_id=eq.${keeperProfile.id}` },
        (payload) => { if (payload.new.sender_id===activeThread.sender_id||payload.new.sender_id===user.id) setMessages(prev=>[...prev,payload.new]) })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [activeThread, keeperProfile])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }) }, [messages])

  const sendMessage = async () => {
    if (!input.trim() || !activeThread) return
    const body = input.trim(); setInput('')
    await supabase.from('messages').insert({ sender_id: user.id, keeper_id: keeperProfile.id, body, listing_id: activeThread.listing_id||null })
    loadThreads()
  }

  return (
    <div className="flex h-[calc(100vh-48px)] md:h-screen overflow-hidden">
      {/* Thread list */}
      <div className={`w-full md:w-72 border-r border-parchment-300 bg-parchment-50 flex flex-col ${activeThread?'hidden md:flex':'flex'}`}>
        <div className="px-4 py-4 border-b border-parchment-200">
          <p className="font-mono text-xs text-sienna-500 uppercase tracking-widest mb-0.5">Messages</p>
          <h1 className="font-serif text-lg text-ink-800">Conversations</h1>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 space-y-3">{Array.from({length:4}).map((_,i)=><div key={i} className="flex gap-3"><div className="skeleton w-9 h-9 rounded-full flex-shrink-0"/><div className="flex-1 space-y-1.5"><div className="skeleton h-3 w-3/4 rounded"/><div className="skeleton h-2.5 w-full rounded"/></div></div>)}</div>
          ) : threads.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6 py-10">
              <ChatCircle size={32} className="text-ink-300 mb-3"/>
              <p className="font-serif text-sm text-ink-500">No messages yet</p>
              <p className="text-xs font-sans text-ink-400 mt-1">Readers will message you here about your books.</p>
            </div>
          ) : threads.map(thread => {
            const isActive = activeThread?.sender_id === thread.sender_id
            const unread = !thread.read && thread.sender_id !== user.id
            return (
              <button key={thread.sender_id} onClick={() => setActiveThread(thread)}
                className={`w-full flex items-start gap-3 px-4 py-3 text-left border-b border-parchment-200 hover:bg-parchment-100 transition-colors ${isActive?'bg-parchment-200':''}`}>
                <div className="w-9 h-9 rounded-full flex-shrink-0 bg-parchment-300 flex items-center justify-center text-sm font-serif text-ink-600 relative">
                  {thread.profiles?.avatar_url?<img src={thread.profiles.avatar_url} alt="" className="w-full h-full object-cover rounded-full"/>:thread.profiles?.full_name?.[0]||'?'}
                  {unread && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-sienna-500 rounded-full border-2 border-parchment-50"/>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <p className={`text-sm font-sans truncate ${unread?'font-semibold text-ink-800':'font-medium text-ink-600'}`}>{thread.profiles?.full_name||'Reader'}</p>
                    <span className="text-[10px] font-sans text-ink-400 flex-shrink-0">{fmtTime(thread.sent_at)}</span>
                  </div>
                  {thread.book_listings && <p className="text-[10px] font-sans text-sienna-500 truncate flex items-center gap-1"><BookOpen size={9}/>{thread.book_listings.title}</p>}
                  <p className={`text-xs font-sans truncate mt-0.5 ${unread?'text-ink-700':'text-ink-400'}`}>{thread.sender_id===user.id?'You: ':''}{thread.body}</p>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Chat pane */}
      {activeThread ? (
        <div className="flex-1 flex flex-col bg-parchment-100">
          <div className="flex items-center gap-3 px-5 py-3 bg-parchment-50 border-b border-parchment-300">
            <button onClick={()=>setActiveThread(null)} className="md:hidden p-1 text-ink-400">←</button>
            <div className="w-8 h-8 rounded-full bg-parchment-300 flex items-center justify-center text-sm font-serif text-ink-600">
              {activeThread.profiles?.full_name?.[0]||'?'}
            </div>
            <div>
              <p className="text-sm font-sans font-medium text-ink-700">{activeThread.profiles?.full_name}</p>
              {activeThread.book_listings && <p className="text-[10px] font-sans text-sienna-500 flex items-center gap-1"><BookOpen size={9}/>{activeThread.book_listings.title}</p>}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-3">
            {messages.map(msg => {
              const isMe = msg.sender_id === user.id
              return (
                <div key={msg.id} className={`flex ${isMe?'justify-end':'justify-start'}`}>
                  <div className={isMe?'chat-bubble-patron':'chat-bubble-keeper'}>
                    <p className="text-sm font-sans leading-relaxed">{msg.body}</p>
                    <p className={`text-[10px] mt-1 ${isMe?'text-parchment-400':'text-ink-400'}`}>{format(new Date(msg.sent_at),'HH:mm')}</p>
                  </div>
                </div>
              )
            })}
            <div ref={bottomRef}/>
          </div>
          <div className="px-5 py-3 bg-parchment-50 border-t border-parchment-300">
            <div className="flex gap-2">
              <input type="text" value={input} onChange={e=>setInput(e.target.value)}
                onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage()}}}
                placeholder="Type a message…" className="input-field flex-1 py-2 text-sm"/>
              <button onClick={sendMessage} disabled={!input.trim()} className="btn-primary px-3 py-2"><PaperPlaneRight size={16}/></button>
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center bg-parchment-100">
          <div className="text-center"><ChatCircle size={40} className="text-ink-200 mx-auto mb-3"/><p className="font-serif text-ink-400">Select a conversation</p></div>
        </div>
      )}
    </div>
  )
}
