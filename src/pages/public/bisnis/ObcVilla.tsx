import {
	LogIn,
	LogOut,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import LandingNavbar from '../../../components/layouts/LandingNavbar'
import LandingFooter from '../../../components/layouts/LandingFooter'
import LazySection from '../../../components/common/LazySectionHome'
import ScrollReveal from '../../../components/animation/ScrollReveal'
import { UnitBisnis } from '../../../components/ui/OtherUnitBisnis'
import { WhatsAppCard } from '../../../components/ui/WhatsAppCard'
import UnitLokasi from './UnitLokasi'
import UnitGallery from './UnitGallery'
import heroImage from '../../../assets/images/unit-bisnis/villa.webp'
import heroImageMobile from '../../../assets/images/unit-bisnis/villa-mobile.webp'
import roomIcon from '../../../assets/icon/kamar.svg'
import bathroomIcon from '../../../assets/icon/kamarmandi.svg'
import livingRoomIcon from '../../../assets/icon/kursi.svg'
import loungeIcon from '../../../assets/icon/kursi22.svg'
import parkingIcon from '../../../assets/icon/parkir.svg'
import gardenIcon from '../../../assets/icon/bunga.svg'
import kitchenIcon from '../../../assets/icon/kitchen.svg'
import driverIcon from '../../../assets/icon/user.svg'
import balconyIcon from '../../../assets/icon/balkon.svg'
import airConditioningIcon from '../../../assets/icon/ac.svg'
import televisionIcon from '../../../assets/icon/televisi.svg'
import wifiIcon from '../../../assets/icon/wifi.svg'
import galleryImage1 from '../../../assets/images/unit-bisnis/villa-fasilitas/fas1.webp'
import galleryImage2 from '../../../assets/images/unit-bisnis/villa-fasilitas/fas2.webp'
import galleryImage3 from '../../../assets/images/unit-bisnis/villa-fasilitas/fas3.webp'
import galleryImage4 from '../../../assets/images/unit-bisnis/villa-fasilitas/fas4.webp'
import galleryImage5 from '../../../assets/images/unit-bisnis/fasilitas-guest/fas5.webp'
import galleryImage6 from '../../../assets/images/unit-bisnis/villa-fasilitas/fas6.webp'
import galleryImage7 from '../../../assets/images/unit-bisnis/villa-fasilitas/fas7.webp'
import galleryImage8 from '../../../assets/images/unit-bisnis/villa-fasilitas/fas8.webp'

interface Facility {
	icon: string
	label: string
}

// Ringkasan cepat yang tampil di bawah deskripsi hero — sesuaikan dengan data villa aktual
const QUICK_FACTS = ['3 kamar tidur', '3 kamar mandi', '1 ruang keluarga', '2 ruang santai']

// Fasilitas villa — urutan mengikuti tampilan 3 kolom di mockup
const FACILITIES: Facility[] = [
	{ icon: roomIcon, label: '3 Kamar Tidur' },
	{ icon: bathroomIcon, label: '3 Kamar Mandi' },
	{ icon: livingRoomIcon, label: '1 Ruang Keluarga' },
	{ icon: loungeIcon, label: '2 Ruang Santai' },
	{ icon: parkingIcon, label: 'Lapangan Parkir (Parking Lot)' },
	{ icon: gardenIcon, label: 'Taman' },
	{ icon: kitchenIcon, label: 'Kitchen (Kulkas, Kompor, Microwave)' },
	{ icon: driverIcon, label: 'Ruang Driver' },
	{ icon: balconyIcon, label: 'Balkon' },
	{ icon: airConditioningIcon, label: 'AC' },
	{ icon: televisionIcon, label: 'TV' },
	{ icon: wifiIcon, label: 'Free Wi-Fi' },
]

const GALLERY_IMAGES = [
	galleryImage1,
	galleryImage2,
	galleryImage3,
	galleryImage4,
	galleryImage5,
	galleryImage6,
	galleryImage7,
	galleryImage8,
]

function VillaPage() {
	const { t } = useTranslation()

	return (
		<div className="min-h-screen bg-obc-ivory pb-[130px] lg:pb-0">
			<LandingNavbar />

			<section className="hero-enter relative h-[360px] overflow-hidden md:h-auto md:min-h-[100svh]">
				<picture className="absolute inset-0 block">
					<source media="(max-width: 768px)" srcSet={heroImageMobile} />
					<img src={heroImage} alt="OBC Villa" width={1280} height={720} loading="eager" fetchPriority="high" decoding="async" className="hero-background-enter absolute inset-0 h-full w-full object-cover object-top md:object-center" />
				</picture>
				<div className="absolute inset-0 hidden bg-gradient-to-t from-obc-charcoal/60 via-obc-charcoal/10 to-transparent md:block" />
				<div
					className="absolute left-0 top-0 hidden h-full w-[72%] max-w-[763.59px] md:block lg:w-[65%] xl:w-[58%] 2xl:w-[52%]"
					style={{
						background:
							'linear-gradient(90deg, #FAFAF2 0%, rgba(250, 250, 242, 0.9) 40.87%, rgba(250, 250, 242, 0.592749) 65.38%, rgba(250, 250, 242, 0) 90.87%)',
					}}
				/>

				<div className="hero-content-enter relative z-10 hidden min-h-[100svh] w-full items-center pb-12 pt-24 md:flex">
					<div className="mx-auto w-full max-w-[1246px] px-8 md:px-10">
						<div className="w-full max-w-[472px] text-black md:max-w-[380px] lg:max-w-[440px] xl:max-w-[472px]">
							<span className="inline-flex items-center gap-2 font-['Montserrat'] text-[12px] font-semibold uppercase leading-[16px] tracking-[1.4px] text-black lg:text-[14px]">
								<span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#000000]" />
								{t('units.villa.category')}
							</span>
							<h1 className="mt-5 font-['Montserrat'] text-[40px] font-bold leading-[52px] tracking-[1.5px] text-black lg:text-[48px] lg:leading-[60px] xl:text-[56px] xl:leading-[70px]">
								{t('units.villa.title')}
							</h1>
							<p className="mt-4 max-w-[400px] text-justify font-['Montserrat'] text-[16px] font-normal leading-[26px] tracking-[0.18px] text-black lg:text-[18px] lg:leading-[29.25px]">
								{t('units.villa.desc')}
							</p>
							<p className="mt-4 font-['Montserrat'] text-[13px] font-medium leading-[18px] tracking-[0.52px] text-black">
								{QUICK_FACTS.join(' · ')}
							</p>
						</div>
					</div>
				</div>
			</section>

			
			<div className="relative z-10 -mt-7 rounded-t-[28px] bg-obc-ivory md:mt-0 md:rounded-none md:bg-transparent">
			<LazySection minHeight={900}>
			<ScrollReveal>
			<div className="mx-auto max-w-[1200px] md:px-8 lg:flex lg:items-stretch lg:gap-10">
				{/* Kolom kiri */}
				<div className="min-w-0 lg:w-2/3">
					{/* Tentang */}
					<section className="px-5 pb-10 pt-8 min-[400px]:px-[30px] md:px-0 md:py-14">
						<div className="flex flex-col">
							<h1 className="order-1 text-center font-['Montserrat'] text-[22px] font-semibold leading-[30px] text-black md:hidden">
								{t('units.villa.title')}
							</h1>

							<div className="order-2 mb-8 mt-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-3 min-[400px]:flex-nowrap md:order-4 md:mb-0 md:mt-8 md:flex-wrap md:justify-center md:gap-x-12 md:gap-y-4 md:border-t md:border-obc-border md:pt-6">
								<div className="flex items-center justify-center gap-2 text-left md:text-center">
									<img src={roomIcon} alt="" className="h-5 w-5 shrink-0 object-contain" aria-hidden="true" />
									<div>
										<p className="font-['Montserrat'] text-[10px] font-semibold uppercase leading-[15.4px] tracking-[1px] text-[#41493D] md:text-[11px] md:tracking-[1.65px]">Kapasitas</p>
										<p className="font-['Montserrat'] text-[13px] font-semibold leading-[19.6px] tracking-[0.3px] text-[#222022] md:text-[14px] md:tracking-[0.56px]">3 Kamar Tidur</p>
									</div>
								</div>
								<div className="flex items-center justify-center gap-2 text-left md:text-center">
									<LogIn size={18} className="shrink-0 text-[#222022]" />
									<div>
										<p className="font-['Montserrat'] text-[10px] font-semibold uppercase leading-[15.4px] tracking-[1px] text-[#41493D] md:text-[11px] md:tracking-[1.65px]">Check-in</p>
										<p className="font-['Montserrat'] text-[13px] font-semibold leading-[19.6px] tracking-[0.3px] text-[#222022] md:text-[14px] md:tracking-[0.56px]">14.00 WIB</p>
									</div>
								</div>
								<div className="flex items-center justify-center gap-2 text-left md:text-center">
									<LogOut size={18} className="shrink-0 text-[#222022]" />
									<div>
										<p className="font-['Montserrat'] text-[10px] font-semibold uppercase leading-[15.4px] tracking-[1px] text-[#41493D] md:text-[11px] md:tracking-[1.65px]">Check-out</p>
										<p className="font-['Montserrat'] text-[13px] font-semibold leading-[19.6px] tracking-[0.3px] text-[#222022] md:text-[14px] md:tracking-[0.56px]">12.00 WIB</p>
									</div>
								</div>
							</div>

							<h2 className="order-5 mt-8 font-['Montserrat'] text-[18px] font-semibold leading-[100%] tracking-[0%] text-black md:order-1 md:mt-0 md:text-[25px]">
								{t('units.villa.aboutTitle')}
							</h2>
							<p className="order-6 mt-3 max-w-[653px] text-justify font-['Montserrat'] text-[13px] font-normal leading-[22px] tracking-[0px] text-black md:order-2 md:mt-4 md:text-[16px] md:leading-[26px]">
								{t('units.villa.aboutText')}
							</p>
						</div>
					</section>

					<section className="px-5 pb-14 min-[400px]:px-[30px] md:px-0">
						<div>
							<h2 className="font-['Montserrat'] text-[20px] font-semibold leading-[28px] tracking-[1px] text-[#222022]">
								{t('units.villa.facilitiesTitle')}
							</h2>
							<div className="mt-7 grid grid-cols-1 gap-x-3 gap-y-5 min-[360px]:grid-cols-2 md:mt-6 md:grid-cols-3 md:gap-x-6 md:gap-y-4">
								{FACILITIES.map((facility) => {
									return (
										<div key={facility.label} className="flex items-center gap-3">
											<img
												src={facility.icon}
												alt=""
												className="h-6 w-6 shrink-0 object-contain md:h-5 md:w-5"
												aria-hidden="true"
											/>
											<span className="font-['Montserrat'] text-[13px] font-medium leading-[19.6px] tracking-[0.3px] text-[#222022] md:text-[14px] md:tracking-[0.56px]">
												{facility.label}
											</span>
										</div>
									)
								})}
							</div>
						</div>
					</section>
				</div>

				<aside className="hidden lg:block lg:w-1/3 lg:pt-14">
					<div className="sticky top-24 mb-12">
						<WhatsAppCard
							tenantSlug="villa"
							className="lg:!w-full"
							title={t('units.villa.whatsappCardTitle')}
							description={t('units.villa.whatsappCardDesc')}
						/>
					</div>
				</aside>
			</div>
			</ScrollReveal>
			</LazySection>
			</div>

			<UnitGallery
				images={GALLERY_IMAGES}
				unitName="OBC Villa"
				badge="Galeri"
				title={t('units.villa.galleryTitle')}
				variant="villa"
			/>

			<UnitLokasi
				title={t('units.villa.locationTitle')}
				address="Jl. Rancabentang 1 No.10, Kec. Cidadap, Kota Bandung, Jawa Barat 40142"
				mapLabel="OBC Villa"
				latitude={-6.874537072865878}
				longitude={107.6069089060377}
			/>

			<LazySection minHeight={600}>
			<ScrollReveal>
			<UnitBisnis excludeSlug="villa" />
			</ScrollReveal>
			</LazySection>

			<LandingFooter />

			{/* Card WhatsApp (mobile & tablet, < lg): fixed di bawah layar, versi ringkas (variant="bar") */}
			<div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.06] bg-white/95 px-4 pb-4 pt-3 shadow-[0px_-4px_12px_0px_rgba(0,0,0,0.08)] backdrop-blur-md lg:hidden">
				<div className="mx-auto w-full max-w-[720px]">
					<WhatsAppCard
						tenantSlug="villa"
						variant="bar"
						title={t('units.villa.whatsappCardTitle')}
						description={t('units.villa.whatsappCardDesc')}
					/>
				</div>
			</div>
		</div>
	)
}

export default VillaPage