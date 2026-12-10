import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom'
import ScrollToTop from './components/common/ScrollToTop'
import { FailedToLoadPage, NoInternetPage, PageNotFoundPage } from './components/ui/modal/ErrorState'
import LoadingState from './components/ui/modal/LoadingState'
import AppRoutes from './routes/AppRoutes'

const WhatsAppIcon = lazy(() => import('./components/ui/WhatsAppIcon'))
const Toaster = lazy(() => import('sonner').then((module) => ({ default: module.Toaster })))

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
  const [isWhatsAppEnabled, setIsWhatsAppEnabled] = useState(false)
  const [isToasterEnabled, setIsToasterEnabled] = useState(false)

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

  useEffect(() => {
    const enableToaster = () => setIsToasterEnabled(true)
    window.addEventListener('pointerdown', enableToaster, { once: true, passive: true })
    window.addEventListener('keydown', enableToaster, { once: true })

    return () => {
      window.removeEventListener('pointerdown', enableToaster)
      window.removeEventListener('keydown', enableToaster)
    }
  }, [])

  useEffect(() => {
    const enableWhatsApp = () => setIsWhatsAppEnabled(true)
    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(enableWhatsApp, { timeout: 2000 })
      return () => window.cancelIdleCallback(idleId)
    }

    const timeoutId = window.setTimeout(enableWhatsApp, 1000)
    return () => window.clearTimeout(timeoutId)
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
      {isOnline && isWhatsAppEnabled && (
        <Suspense fallback={null}>
          <WhatsAppIcon />
        </Suspense>
      )}
      {isToasterEnabled && (
        <Suspense fallback={null}>
          <Toaster position="top-right" richColors duration={3000} closeButton />
        </Suspense>
      )}
    </BrowserRouter>
  )
}

export default App
