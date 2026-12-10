import { Suspense, lazy, useEffect, useRef, type ReactNode } from 'react'
import { preload } from 'react-dom'

import LandingNavbar from '../../components/layouts/LandingNavbar'
import LandingFooter from '../../components/layouts/LandingFooter'
import LazySection from '../../components/common/LazySectionHome'
import ScrollReveal from '../../components/animation/ScrollReveal'
import heroImage from '../../assets/images/lapang/Meja Billiard.webp'
import heroImageMobile from '../../assets/images/lapang/Meja Billiard-mobile.webp'
const loadHero = () => import('./home/Hero')
const loadPromoBanner = () => import('./home/PromoBanner')
const loadTentangKami = () => import('./home/TentangKami')
const loadUnitBisnis = () => import('./home/UnitBisnis')
const loadSportCenter = () => import('./home/SportCenter')
const loadMembership = () => import('./home/Membership')
const loadGedungMultifungsi = () => import('./home/GedungMultifungsi')
const loadGaleri = () => import('./home/Galeri')
const loadTestimoni = () => import('./home/Testimoni')
const loadLokasi = () => import('./home/Lokasi')

const Hero = lazy(loadHero)
const PromoBanner = lazy(loadPromoBanner)
const TentangKami = lazy(loadTentangKami)
const UnitBisnis = lazy(loadUnitBisnis)
const SportCenter = lazy(loadSportCenter)
const Membership = lazy(loadMembership)
const GedungMultifungsi = lazy(loadGedungMultifungsi)
const Galeri = lazy(loadGaleri)
const Testimoni = lazy(loadTestimoni)
const Lokasi = lazy(loadLokasi)

// Urutan preload sesuai urutan section di halaman
const sectionLoaders = [
	loadPromoBanner,
	loadTentangKami,
	loadUnitBisnis,
	loadSportCenter,
	loadMembership,
	loadGedungMultifungsi,
	loadGaleri,
	loadTestimoni,
	loadLokasi,
]

const IMAGE_FADE_MS = 500
const IMAGE_FADE_EASING = 'cubic-bezier(0.16, 1, 0.3, 1)'

const HeroFallback = () => (
	<div className="h-[600px] w-full animate-pulse bg-[#f5f0e8]" />
)

/*
 * Memuat chunk section satu per satu saat browser idle (setelah hero tampil),
 */
function usePreloadSections() {
	useEffect(() => {
		let cancelled = false
		let handle = 0

		const schedule = (fn: () => void) => {
			if (typeof window.requestIdleCallback === 'function') {
				handle = window.requestIdleCallback(fn, { timeout: 1500 })
			} else {
				handle = window.setTimeout(fn, 180)
			}
		}

		const run = async () => {
			await loadHero().catch(() => {})

			const isMobile = window.matchMedia?.('(max-width: 767px)').matches ?? window.innerWidth < 768
			if (isMobile) return

			// Desktop tetap prefetch beberapa section awal. Mobile menunggu dekat viewport.
			for (const load of sectionLoaders.slice(0, 3)) {
				if (cancelled) return
				await new Promise<void>((resolve) => schedule(resolve))
				await load().catch(() => {})
			}
		}

		run()

		return () => {
			cancelled = true
			if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(handle)
			else window.clearTimeout(handle)
		}
	}, [])
}

/*
 * Membuat gambar di dalam section muncul dengan halus.
 */
function SmoothImages({ children }: { children: ReactNode }) {
	const ref = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const root = ref.current
		if (!root) return

		const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
		const isMobile = window.matchMedia?.('(max-width: 767px)').matches ?? window.innerWidth < 768
		const handled = new WeakSet<HTMLImageElement>()
		const timers: number[] = []

		const prepare = (img: HTMLImageElement) => {
			if (handled.has(img)) return
			handled.add(img)

			img.decoding = 'async'

			// Mobile tidak perlu fade DOM + MutationObserver; tampilkan gambar langsung.
			if (isMobile || prefersReduced || (img.complete && img.naturalWidth > 0)) return

			img.style.opacity = '0'
			img.style.transition = `opacity ${IMAGE_FADE_MS}ms ${IMAGE_FADE_EASING}`

			let shown = false
			const show = () => {
				if (shown) return
				shown = true
				// Frame berikutnya supaya opacity 0 sempat dirender sebelum fade dimulai
				requestAnimationFrame(() => {
					img.style.opacity = ''
					timers.push(
						window.setTimeout(() => {
							img.style.transition = ''
						}, IMAGE_FADE_MS + 50),
					)
				})
			}

			img.addEventListener('load', () => {
				if (typeof img.decode === 'function') img.decode().then(show, show)
				else show()
			}, { once: true })
			img.addEventListener('error', show, { once: true })
		}

		root.querySelectorAll('img').forEach(prepare)

		if (isMobile) return () => {}

		// Tangkap gambar yang baru muncul belakangan (komponen lazy / render ulang)
		const observer = new MutationObserver((mutations) => {
			mutations.forEach((mutation) => {
				mutation.addedNodes.forEach((node) => {
					if (node instanceof HTMLImageElement) prepare(node)
					else if (node instanceof Element) node.querySelectorAll('img').forEach(prepare)
				})
			})
		})
		observer.observe(root, { childList: true, subtree: true })

		return () => {
			observer.disconnect()
			timers.forEach((id) => window.clearTimeout(id))
		}
	}, [])

	// display: contents agar wrapper ini tidak mengubah layout section
	return (
		<div ref={ref} className="contents">
			{children}
		</div>
	)
}

function Section({ minHeight, className = '', children }: { minHeight: number; className?: string; children: ReactNode }) {
	return (
		<LazySection minHeight={minHeight} className={className}>
			<Suspense fallback={<div aria-hidden="true" style={{ minHeight }} />}>
				<ScrollReveal>
					<SmoothImages>{children}</SmoothImages>
				</ScrollReveal>
			</Suspense>
		</LazySection>
	)
}

function HomePage() {
	const isMobile = window.matchMedia?.('(max-width: 767px)').matches ?? window.innerWidth < 768
	preload(isMobile ? heroImageMobile : heroImage, { as: 'image', fetchPriority: 'high' })
	usePreloadSections()

	return (
		<div className="min-h-screen overflow-x-hidden bg-[#fffff7] font-body text-[#343133]">
			<LandingNavbar />
			<main id="beranda">
				{/* 1. Hero Section: langsung load (above the fold), muncul dengan fade-in */}
				<Suspense fallback={<HeroFallback />}>
					<div className="hero-enter">
						<Hero />
					</div>
				</Suspense>

				{/* 2. Promo Banner */}
				<Section minHeight={isMobile ? 281 : 477}>
					<PromoBanner />
				</Section>

				{/* 3. Tentang OBC Group */}
				<Section minHeight={500}>
					<TentangKami />
				</Section>

				{/* 4. Bisnis Kami (Unit Bisnis) */}
				<Section minHeight={500}>
					<UnitBisnis />
				</Section>

				{/* 5. OBC Sport Center */}
				<Section minHeight={500}>
					<SportCenter />
				</Section>

				{/* 6. Membership */}
				<Section minHeight={500}>
					<Membership />
				</Section>

				{/* 7. Gedung Multifungsi / Event Space */}
				<Section minHeight={500}>
					<GedungMultifungsi />
				</Section>

				{/* 8. Galeri */}
				<Section minHeight={500}>
					<Galeri />
				</Section>

				{/* 9. Testimoni */}
				<Section minHeight={400} className="pb-4 lg:pb-6">
					<Testimoni />
				</Section>

				{/* 10. Lokasi OBC Group */}
				<Section minHeight={500} className="pb-8 lg:pb-12">
					<Lokasi />
				</Section>
			</main>
			<LandingFooter />
		</div>
	)
}

export default HomePage