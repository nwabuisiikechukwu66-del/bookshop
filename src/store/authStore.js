import { create } from 'zustand'
import { supabase } from '../lib/supabase'

export const useAuthStore = create((set, get) => ({
  user: null, profile: null, keeperProfile: null, loading: true, initialized: false,

  init: async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.user) await get().fetchProfile(session.user)
    set({ loading: false, initialized: true })
    supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) { set({ user: session.user }); await get().fetchProfile(session.user) }
      else set({ user: null, profile: null, keeperProfile: null })
    })
  },

  fetchProfile: async (user) => {
    set({ user })
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    set({ profile })
    if (profile?.role === 'keeper' || profile?.role === 'admin') {
      const { data: keeperProfile } = await supabase.from('keeper_profiles').select('*').eq('user_id', user.id).single()
      set({ keeperProfile })
    }
  },

  signUp: async ({ email, password, fullName, role = 'patron' }) => {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName, role } } })
    if (error) throw error
    return data
  },

  signIn: async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  },

  signOut: async () => {
    await supabase.auth.signOut()
    set({ user: null, profile: null, keeperProfile: null })
  },

  updateProfile: async (updates) => {
    const { user } = get()
    const { data, error } = await supabase.from('profiles').update(updates).eq('id', user.id).select().single()
    if (error) throw error
    set({ profile: data })
    return data
  },
}))
