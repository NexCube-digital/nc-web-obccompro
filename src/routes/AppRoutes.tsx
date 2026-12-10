import { lazy, Suspense, useEffect, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import { Navigate, Route, useNavigate } from 'react-router-dom'
import { UserRestrictionPage } from '../components/ui/modal/ErrorState'
import { authService } from '../services/auth'
import { clearAuthSession } from '../services/api'
import type { StaffRole } from '../pages/dashboard/services/admin/AccountService'

type PreloadablePage<T extends ComponentType> = LazyExoticComponent<T> & {
	preload: () => Promise<{ default: T }>
}

// eslint-disable-next-line react-refresh/only-export-components -- Helper preload route disimpan bersama definisi route.
export function lazyPreload<T extends ComponentType>(factory: () => Promise<{ default: T }>) {
	let modulePromise: Promise<{ default: T }> | undefined
	const load = () => {
		if (!modulePromise) {
			modulePromise = factory().catch((error: unknown) => {
				modulePromise = undefined
				throw error
			})
		}
		return modulePromise
	}

	const Component = lazy(load) as PreloadablePage<T>
	Component.preload = load
	return Component
}

const ProtectedProviders = lazy(() => import('./ProtectedProviders'))

const ALL_STAFF_ROLES: StaffRole[] = ['super_admin', 'admin', 'marketing', 'sport']
const ADMIN_ROLES: StaffRole[] = ['super_admin', 'admin']
const OPERATIONAL_ROLES: StaffRole[] = ['super_admin', 'admin', 'sport']
const CONTENT_ROLES: StaffRole[] = ['super_admin', 'admin', 'marketing']
const SUPER_ADMIN_ROLE: StaffRole[] = ['super_admin']

function RequireAuth({ children, allowedRoles }: { children: ReactNode; allowedRoles?: StaffRole[] }) {
	const navigate = useNavigate()
	const session = authService.getCurrentSession()
	const sessionExpiresAt = (session as (typeof session & { sessionExpiresAt?: number }))?.sessionExpiresAt

	useEffect(() => {
		if (typeof sessionExpiresAt !== 'number') return

		const timeout = window.setTimeout(() => {
			clearAuthSession()
			navigate('/login', { replace: true })
		}, Math.max(0, sessionExpiresAt - Date.now()))

		return () => window.clearTimeout(timeout)
	}, [navigate, sessionExpiresAt])

	if (!session) return <Navigate to="/login" replace />
	if (allowedRoles && !allowedRoles.includes(session.user.role as StaffRole)) {
		return <UserRestrictionPage onAction={() => navigate('/dashboard', { replace: true })} />
	}

	return (
		<Suspense fallback={null}>
			<ProtectedProviders>{children}</ProtectedProviders>
		</Suspense>
	)
}

const HomePage = lazyPreload(() => import('../pages/public/HomePage'))
const AboutPage = lazyPreload(() => import('../pages/public/AboutPage'))
const BusinessUnitPage = lazyPreload(() => import('../pages/public/BusinesUnitPage'))
const GalleryPage = lazyPreload(() => import('../pages/public/GalleryPage'))
const GuestHousePage = lazyPreload(() => import('../pages/public/bisnis/GuestHouse'))
const ObcAgribisnis = lazyPreload(() => import('../pages/public/bisnis/ObcAgribisnis'))
const ObcCoffee = lazyPreload(() => import('../pages/public/bisnis/ObcCoffe'))
const ObcFoodcourt = lazyPreload(() => import('../pages/public/bisnis/ObcFoodcourt'))
const ObcLaundry = lazyPreload(() => import('../pages/public/bisnis/ObcLaundry'))
const ObcVilla = lazyPreload(() => import('../pages/public/bisnis/ObcVilla'))
const DashboardPage = lazyPreload(() => import('../pages/dashboard/admin/DashboardPage'))
const LoginPage = lazyPreload(() => import('../pages/dashboard/auth/Login'))
const StaffAuthBridgePage = lazyPreload(() => import('../pages/dashboard/auth/StaffAuthBridge'))
const ForgetPasswordPage = lazyPreload(() => import('../pages/dashboard/auth/ForgetPassword'))
const SettingAccountPage = lazyPreload(() => import('../pages/dashboard/auth/SettingAccount'))
const SportBookingPage = lazyPreload(() => import('../pages/dashboard/sport/booking/SportBooking'))
const SportCourtPage = lazyPreload(() => import('../pages/dashboard/sport/court/Management'))
const SportHargaPage = lazyPreload(() => import('../pages/dashboard/sport/harga/SportHarga'))
const SportPackagePage = lazyPreload(() => import('../pages/dashboard/sport/paket/Management'))
const SportPromoPage = lazyPreload(() => import('../pages/dashboard/sport/promo/Management'))
const SportMembershipPage = lazyPreload(() => import('../pages/dashboard/sport/membership/SportMembership'))
const TestimoniPage = lazyPreload(() => import('../pages/dashboard/cms/testimonial/Testimoni'))
const KontakLokasiPage = lazyPreload(() => import('../pages/dashboard/cms/contact/SiteContactManagement'))
const PelangganPage = lazyPreload(() => import('../pages/dashboard/cms/customer/Management'))
const LaporanPage = lazyPreload(() => import('../pages/dashboard/admin/reports/Management'))
const InvoiceManagementPage = lazyPreload(() => import('../pages/dashboard/admin/invoices/Management'))
const InvoiceCardPaymentPage = lazyPreload(() => import('../pages/dashboard/admin/invoices/detail/CreditCardPaymentPage'))
const InvoiceFinalizingPage = lazyPreload(() => import('../pages/dashboard/admin/invoices/detail/FinalisasiOrder'))
const InvoiceSuccessPage = lazyPreload(() => import('../pages/dashboard/admin/invoices/detail/SuccessOrder'))
const InvoiceFailedPage = lazyPreload(() => import('../pages/dashboard/admin/invoices/detail/FailedOrder'))
const StaffPage = lazyPreload(() => import('../pages/dashboard/admin/staff/Management'))
const TrashManagementPage = lazyPreload(() => import('../pages/dashboard/admin/trash/Management'))
const PortfolioPage = lazyPreload(() => import('../pages/dashboard/cms/portfolio/Management'))
const RolePermissionsPage = lazyPreload(() => import('../pages/dashboard/admin/role/Management'))
const ReportsPage = LaporanPage
const ActivitiesPage = lazyPreload(() => import('../pages/dashboard/admin/logs/Management'))
const CustomersManagementPage = PelangganPage
const CmsBusinessUnitsPage = lazyPreload(() => import('../pages/dashboard/cms/unit-bisnis/Management'))

const routeComponents: Record<string, PreloadablePage<ComponentType>> = {
	'/': HomePage,
	'/tentang-kami': AboutPage,
	'/unit-bisnis': BusinessUnitPage,
	'/galeri': GalleryPage,
	'/unit-bisnis/guest-house': GuestHousePage,
	'/unit-bisnis/villa': ObcVilla,
	'/unit-bisnis/laundry': ObcLaundry,
	'/unit-bisnis/food-court': ObcFoodcourt,
	'/unit-bisnis/coffee': ObcCoffee,
	'/unit-bisnis/agribisnis': ObcAgribisnis,
	'/dashboard': DashboardPage,
	'/login': LoginPage,
	'/lupa-password': ForgetPasswordPage,
	'/settingaccount': SettingAccountPage,
	'/sport/booking': SportBookingPage,
	'/sport/court': SportCourtPage,
	'/sport/harga': SportHargaPage,
	'/sport/paket': SportPackagePage,
	'/sport/promo': SportPromoPage,
	'/sport/membership': SportMembershipPage,
	'/invoice-payment/card': InvoiceCardPaymentPage,
	'/invoice-payment/finalizing': InvoiceFinalizingPage,
	'/invoice-payment/success': InvoiceSuccessPage,
	'/invoice-payment/failed': InvoiceFailedPage,
	'/testimoni': TestimoniPage,
	'/kontak-lokasi': KontakLokasiPage,
	'/pelanggan': PelangganPage,
	'/admin/customers': CustomersManagementPage,
	'/admin/cms/unit-bisnis': CmsBusinessUnitsPage,
	'/laporan': LaporanPage,
	'/admin/reports': ReportsPage,
	'/admin/activities': ActivitiesPage,
	'/staff': StaffPage,
	'/admin/trash': TrashManagementPage,
	'/admin/portfolio': PortfolioPage,
	'/admin/role-permissions': RolePermissionsPage,
}

// eslint-disable-next-line react-refresh/only-export-components -- Dipakai TransitionLink sebelum navigasi.
export function preloadRoute(to: string): Promise<void> {
	const pathname = (to.split(/[?#]/, 1)[0] || '/').replace(/\/+$/, '') || '/'
	const route = routeComponents[pathname]
	return route ? route.preload().then(() => undefined) : Promise.resolve()
}


const AppRoutes = (
	<>

		{/* public */}
		<Route path="/" element={<HomePage />} />
		<Route path="/tentang-kami" element={<AboutPage />} />
		<Route path="/unit-bisnis" element={<BusinessUnitPage />} />
		<Route path="/galeri" element={<GalleryPage />} />
		<Route path="/unit-bisnis/guest-house" element={<GuestHousePage />} />
		<Route path="/unit-bisnis/villa" element={<ObcVilla />} />
		<Route path="/unit-bisnis/laundry" element={<ObcLaundry />} />
		<Route path="/unit-bisnis/food-court" element={<ObcFoodcourt />} />
		<Route path="/unit-bisnis/coffee" element={<ObcCoffee />} />
		<Route path="/unit-bisnis/agribisnis" element={<ObcAgribisnis />} />
		<Route path="/invoice-payment/card" element={<InvoiceCardPaymentPage />} />
		<Route path="/invoice-payment/finalizing" element={<InvoiceFinalizingPage />} />
		<Route path="/invoice-payment/success" element={<InvoiceSuccessPage />} />
		<Route path="/invoice-payment/failed" element={<InvoiceFailedPage />} />

		{/* dashboard */}
		<Route path="/dashboard" element={<RequireAuth allowedRoles={ALL_STAFF_ROLES}><DashboardPage /></RequireAuth>} />
		<Route path="/auth/bridge" element={<StaffAuthBridgePage />} />
		<Route path="/login" element={<LoginPage />} />
		<Route path="/lupa-password" element={<ForgetPasswordPage />} />
		<Route path="/settingaccount" element={<RequireAuth allowedRoles={ALL_STAFF_ROLES}><SettingAccountPage /></RequireAuth>} />
		{/* sport */}
		<Route path="/sport/booking" element={<RequireAuth allowedRoles={OPERATIONAL_ROLES}><SportBookingPage /></RequireAuth>} />
		<Route path="/sport/court" element={<RequireAuth allowedRoles={OPERATIONAL_ROLES}><SportCourtPage /></RequireAuth>} />
		<Route path="/sport/harga" element={<RequireAuth allowedRoles={OPERATIONAL_ROLES}><SportHargaPage /></RequireAuth>} />
		<Route path="/sport/paket" element={<RequireAuth allowedRoles={OPERATIONAL_ROLES}><SportPackagePage /></RequireAuth>} />
		<Route path="/sport/promo" element={<RequireAuth allowedRoles={OPERATIONAL_ROLES}><SportPromoPage /></RequireAuth>} />
		<Route path="/sport/membership" element={<RequireAuth allowedRoles={OPERATIONAL_ROLES}><SportMembershipPage /></RequireAuth>} />
		
		{/* master */}
		<Route path="/testimoni" element={<RequireAuth allowedRoles={CONTENT_ROLES}><TestimoniPage /></RequireAuth>} />
		<Route path="/kontak-lokasi" element={<RequireAuth allowedRoles={CONTENT_ROLES}><KontakLokasiPage /></RequireAuth>} />
		<Route path="/pelanggan" element={<RequireAuth allowedRoles={ADMIN_ROLES}><PelangganPage /></RequireAuth>} />
		<Route path="/admin/customers" element={<RequireAuth allowedRoles={ADMIN_ROLES}><CustomersManagementPage /></RequireAuth>} />
		<Route path="/admin/cms/unit-bisnis" element={<RequireAuth allowedRoles={CONTENT_ROLES}><CmsBusinessUnitsPage /></RequireAuth>} />
		<Route path="/laporan" element={<RequireAuth allowedRoles={ADMIN_ROLES}><LaporanPage /></RequireAuth>} />
		<Route path="/admin/reports" element={<RequireAuth allowedRoles={ADMIN_ROLES}><ReportsPage /></RequireAuth>} />
		<Route path="/admin/activities" element={<RequireAuth allowedRoles={SUPER_ADMIN_ROLE}><ActivitiesPage /></RequireAuth>} />
		
		{/* admin */}
		<Route path="/admin/invoices" element={<RequireAuth allowedRoles={ADMIN_ROLES}><InvoiceManagementPage /></RequireAuth>} />
		<Route path="/admin/portfolio" element={<RequireAuth allowedRoles={CONTENT_ROLES}><PortfolioPage /></RequireAuth>} />
		<Route path="/admin/role-permissions" element={<RequireAuth allowedRoles={SUPER_ADMIN_ROLE}><RolePermissionsPage /></RequireAuth>} />
		<Route path="/staff" element={<RequireAuth allowedRoles={SUPER_ADMIN_ROLE}><StaffPage /></RequireAuth>} />
		<Route path="/admin/trash" element={<RequireAuth allowedRoles={ADMIN_ROLES}><TrashManagementPage /></RequireAuth>} />	</>
)

export default AppRoutes
