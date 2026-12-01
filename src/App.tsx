import { Component, Suspense, useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom'
import ScrollToTop from './components/common/ScrollToTop'
import LoadingState from './components/ui/modal/LoadingState'
import { FailedToLoadPage, NoInternetPage, PageNotFoundPage } from './components/ui/modal/ErrorState'
import WhatsAppIcon from './components/ui/WhatsAppIcon'
import AppRoutes from './routes/AppRoutes'
import { Toaster } from 'sonner'

class RouteErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return <FailedToLoadPage onAction={() => window.location.reload()} />
    }

    return this.props.children
  }
}

function NotFoundRoute() {
  const navigate = useNavigate()

  return <PageNotFoundPage onAction={() => navigate('/')} />
}

function App() {
  const [isLoading, setIsLoading] = useState(true)
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return (
    <BrowserRouter>
      {isLoading && <LoadingState onComplete={() => setIsLoading(false)} />}
      <ScrollToTop />
      {isOnline ? (
        <RouteErrorBoundary>
          <Suspense fallback={null}>
            <Routes>
              {AppRoutes}
              <Route path="*" element={<NotFoundRoute />} />
            </Routes>
          </Suspense>
        </RouteErrorBoundary>
      ) : (
        <NoInternetPage onAction={() => window.location.reload()} />
      )}
      {isOnline && <WhatsAppIcon />}
      <Toaster position="top-right" richColors duration={3000} closeButton />
    </BrowserRouter>
  )
}

export default App
