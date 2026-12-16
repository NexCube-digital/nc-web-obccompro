import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

const mobileHomeHeroPreload = document.getElementById('mobile-home-hero-preload')
if (location.pathname === '/' && window.matchMedia('(max-width: 767px)').matches) {
  mobileHomeHeroPreload?.setAttribute('media', '(max-width: 767px)')
}

const mountApp = async () => {
  const [, { default: App }] = await Promise.all([import('./i18n'), import('./App.tsx')])
  createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  )
}

void mountApp()
