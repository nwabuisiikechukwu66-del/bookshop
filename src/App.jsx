import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './store/authStore'
import AppShell from './components/layout/AppShell'
import KeeperShell from './components/layout/KeeperShell'
import AuthPage from './pages/AuthPage'
import HomePage from './pages/patron/HomePage'
import SearchPage from './pages/patron/SearchPage'
import BookDetailPage from './pages/patron/BookDetailPage'
import KeeperPublicPage from './pages/patron/KeeperPublicPage'
import MyShelfPage from './pages/patron/MyShelfPage'
import MessagesPage from './pages/patron/MessagesPage'
import ProfilePage from './pages/patron/ProfilePage'
import CheckoutPage from './pages/patron/CheckoutPage'
import KeeperOnboarding from './pages/keeper/KeeperOnboarding'
import KeeperDashboard from './pages/keeper/KeeperDashboard'
import KeeperInventory from './pages/keeper/KeeperInventory'
import KeeperAddBook from './pages/keeper/KeeperAddBook'
import KeeperEditBook from './pages/keeper/KeeperEditBook'
import KeeperOrders from './pages/keeper/KeeperOrders'
import KeeperRentals from './pages/keeper/KeeperRentals'
import KeeperMessages from './pages/keeper/KeeperMessages'
import KeeperSettings from './pages/keeper/KeeperSettings'

const Spinner = () => (
  <div className="min-h-screen bg-parchment-100 flex items-center justify-center">
    <div className="text-center">
      <div className="w-8 h-8 border-2 border-parchment-400 border-t-sienna-500 rounded-full animate-spin mx-auto mb-3" />
      <p className="font-serif text-ink-400 text-sm italic">Opening the library…</p>
    </div>
  </div>
)

const Protected = ({ children, role }) => {
  const { user, profile, loading } = useAuthStore()
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/auth" replace />
  if (role && profile?.role !== role && profile?.role !== 'admin') return <Navigate to="/" replace />
  return children
}

const Guest = ({ children }) => {
  const { user, loading } = useAuthStore()
  if (loading) return <Spinner />
  if (user) return <Navigate to="/" replace />
  return children
}

export default function App() {
  const init = useAuthStore(s => s.init)
  useEffect(() => { init() }, [init])

  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{
        style: { background:'#f5f0e8', color:'#2c2825', border:'1px solid #e0d0b4', borderRadius:'2px', fontFamily:'"Source Sans 3",sans-serif', fontSize:'14px' },
        success: { iconTheme: { primary:'#618248', secondary:'#f5f0e8' } },
        error: { iconTheme: { primary:'#c45e1a', secondary:'#f5f0e8' } },
      }} />
      <Routes>
        <Route path="/auth" element={<Guest><AuthPage /></Guest>} />
        <Route path="/keeper/onboarding" element={<Protected><KeeperOnboarding /></Protected>} />
        <Route path="/keeper" element={<Protected role="keeper"><KeeperShell /></Protected>}>
          <Route index element={<KeeperDashboard />} />
          <Route path="inventory" element={<KeeperInventory />} />
          <Route path="inventory/add" element={<KeeperAddBook />} />
          <Route path="inventory/edit/:id" element={<KeeperEditBook />} />
          <Route path="orders" element={<KeeperOrders />} />
          <Route path="rentals" element={<KeeperRentals />} />
          <Route path="messages" element={<KeeperMessages />} />
          <Route path="settings" element={<KeeperSettings />} />
        </Route>
        <Route path="/" element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="book/:id" element={<BookDetailPage />} />
          <Route path="library/:id" element={<KeeperPublicPage />} />
          <Route path="shelf" element={<Protected><MyShelfPage /></Protected>} />
          <Route path="messages" element={<Protected><MessagesPage /></Protected>} />
          <Route path="profile" element={<Protected><ProfilePage /></Protected>} />
          <Route path="checkout/:type/:id" element={<Protected><CheckoutPage /></Protected>} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
