import { useTranslation } from 'react-i18next'
import LandingNavbar from '../../../components/layouts/LandingNavbar'
import LandingFooter from '../../../components/layouts/LandingFooter'
import LazySection from '../../../components/common/LazySectionHome'
import ScrollReveal from '../../../components/animation/ScrollReveal'
import { UnitBisnis } from '../../../components/ui/OtherUnitBisnis'
import { WhatsAppCard } from '../../../components/ui/WhatsAppCard'
import UnitLokasi from './UnitLokasi'
import UnitGallery from './UnitGallery'
import heroImage from '../../../assets/images/unit-bisnis/foodcourt.webp'
import heroImageMobile from '../../../assets/images/unit-bisnis/foodcourt-mobile.webp'
import foodCourtIcon from '../../../assets/icon/iconstack.io - (Food Fork Drink).svg'
import clockIcon from '../../../assets/icon/clock.svg'
import tableIcon from '../../../assets/icon/meja.svg'
import lightIcon from '../../../assets/icon/lampu.svg'
import trashIcon from '../../../assets/icon/tong_sampah.svg'
import sinkIcon from '../../../assets/icon/wastafel.svg'
import fanIcon from '../../../assets/icon/kipas.svg'
import parkingIcon from '../../../assets/icon/parkir.svg'
import wifiFacilityIcon from '../../../assets/icon/wifi.svg'
import toiletIcon from '../../../assets/icon/toilet.svg'
import mosqueIcon from '../../../assets/icon/mesjid.svg'
import fallbackFacilityIcon from '../../../assets/icon/iconstack.io - (Location 05).svg'
import galleryImage1 from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas1.webp'
import galleryImage2 from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas2.webp'
import galleryImage3 from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas3.webp'
import galleryImage4 from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas4.webp'
import galleryImage5 from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas5.webp'
import galleryImage6 from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas6.webp'
import galleryImage7 from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas7.webp'
import galleryImage8 from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas8.webp'
import galleryImage1Mobile from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas1-mobile.webp'
import galleryImage2Mobile from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas2-mobile.webp'
import galleryImage3Mobile from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas3-mobile.webp'
import galleryImage4Mobile from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas4-mobile.webp'
import galleryImage5Mobile from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas5-mobile.webp'
import galleryImage8Mobile from '../../../assets/images/unit-bisnis/foodcourt-fasilitas/fas8-mobile.webp'

interface Blok {
	name: string
	operationalHours?: string
	tenants: string[]
	facilities: string[]
}

// Daftar area food court untuk kartu info di section "Tentang" (tanda titik ditambahkan saat render)
const AREA_LIST = ['Blok A&B', 'Blok C', 'Blok D', 'Blok E', 'Blok F']

// Data tiap blok — teks tenant & fasilitas disamakan persis dengan desain.
const BLOKS: Blok[] = [
	{
		name: 'BLOK A & B',
		operationalHours: '08:00–20:00',
		tenants: [
			'A7a',
			'A7',
			'A8',
			'A12',
			'A13',
			'B6 Kwetiaw medan',
			'B7 Pablo Burito',
			'B8 Smoke bandit',
			'B9 Mabin sei sapi',
			'B10 Darderdor',
			'B11 Ayam Tumpah Bawang',
			'B12 Jus Jadoel',
			'B13 Vacant',
			'B14 Jajan Yuk',
			'B15 Beja Cuanki',
			'B16 Dim sum',
			'B17 Kedai Rasa',
			'B18 Seblak Bu Neneng',
			'B19 Mie Timie',
			'B20 Sempol',
			'B21 Vacant',
			'B22 Crepecter',
		],
		facilities: [
			'Meja dan kursi makan',
			'Penerangan',
			'Toilet T1 (dibelakang A7a)',
			'Tong sampah (depan B6 dan samping B12)',
			'Free Wifi',
		],
	},
	{
		name: 'BLOK C',
		tenants: ['C1 Ayam goreng Madu', 'C2 Oppo Wae', 'C3 Nasi goreng', 'C4 Warung populer', 'C5 Kios Dewi', 'C6 Kapal Api'],
		facilities: ['Meja dan kursi makan', 'Wastafel depan gate Sport', 'Kipas angin', 'Penerangan', 'Parkir'],
	},
	{
		name: 'BLOK D',
		tenants: [
			'D1 Fortune Cookies',
			'D2 Ayam Tiga Djaya',
			'D3 Vacant',
			'D4 Kedai Apa Ya?',
			'D5 Meet The humble',
			'D6 Ayam Serundeng Ny. Oey',
			'D7 Si Paman',
			'D8 Sambal Overdose',
			'D9 Little Korea',
			'D10 Little Korea',
			'D11 Kedai Sinchi',
			'D12 Billiard',
			'D13 Vacant',
		],
		facilities: [
			'Meja Kursi makan',
			'Tong sampah (bawah tangga area umum D2,area umum D8)',
			'Wastafel (area umum D6&7)',
			'Toilet T2 (area umum D9&10 little Korea)',
			'Penerangan',
		],
	},
	{
		name: 'BLOK E',
		tenants: ['E1 Arsi Juice', 'E2 Lee Snack & Bakery', 'E3 OBC Kitchen', 'E4 Ayam Kangkung', 'E5 Vacant'],
		facilities: [
			'Toilet T3,4,5 (disamping lapangan Futsal 1)',
			'Tong sampah (diarea umum E2)',
			'Meja Kursi makan',
			'Lampu',
		],
	},
	{
		name: 'BLOK F',
		tenants: ['F1 Florist', 'F3 Katsu'],
		facilities: [
			'Mushola & tempat wudhu',
			'Toilet T1 (Belakang A7a)',
			'Tong sampah (diarea umum belakang lapangan Futsal 2)',
			'Meja Kursi makan',
			'Lampu',
		],
	},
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
const GALLERY_MOBILE_IMAGES = [galleryImage1Mobile, galleryImage2Mobile, galleryImage3Mobile, galleryImage4Mobile, galleryImage5Mobile, undefined, undefined, galleryImage8Mobile]

function getFacilityIcon(label: string) {
	const text = label.toLowerCase()
	if (text.includes('meja') || text.includes('kursi')) return tableIcon
	if (text.includes('penerangan') || text.includes('lampu')) return lightIcon
	if (text.includes('tong sampah')) return trashIcon
	if (text.includes('wastafel')) return sinkIcon
	if (text.includes('kipas')) return fanIcon
	if (text.includes('parkir')) return parkingIcon
	if (text.includes('wifi')) return wifiFacilityIcon
	if (text.includes('toilet')) return toiletIcon
	if (text.includes('mushola')) return mosqueIcon
	return fallbackFacilityIcon
}

function BlokSection({ blok, index }: { blok: Blok; index: number }) {
	const { t } = useTranslation()
	const half = Math.ceil(blok.tenants.length / 2)
	const columns = [blok.tenants.slice(0, half), blok.tenants.slice(half)]

	return (
		<div
			className={`py-[19px] sm:py-6 ${
				index >= 2 ? 'mt-2 border-t border-black/[0.06] pt-[38px] sm:mt-0 sm:pt-6' : ''
			}`}
		>
			<h3 className="flex items-center gap-2 font-['Montserrat'] text-[20px] font-semibold uppercase leading-[32px] tracking-[-0.6px] text-black sm:text-[24px]">
				<span className="h-[8px] w-[8px] shrink-0 rounded-full bg-black" />
				{blok.name}
			</h3>

			{blok.operationalHours && (
				<p className="mt-1 font-['Montserrat'] text-[10px] font-semibold uppercase leading-[15px] tracking-[1px] text-black sm:text-[11px] sm:leading-[16.5px] sm:tracking-[1.1px]">
					{t('common.operationalHours')}: {blok.operationalHours}
				</p>
			)}

			<p className="mt-3 font-['Montserrat'] text-[10px] font-semibold uppercase leading-[15px] tracking-[1px] text-[#41493D] sm:mt-4 sm:text-[11px] sm:leading-[16.5px] sm:tracking-[1.1px]">
				{t('common.areaInformation')}
			</p>

			<div className="mt-2 w-full rounded-lg border border-[#E2E2E2] bg-white px-3.5 py-3 sm:mt-3 sm:px-4">
				<div className="grid grid-cols-1 items-start gap-x-2 min-[360px]:grid-cols-2 sm:gap-x-4">
					{columns.map((column, colIndex) => (
						<div key={colIndex} className="flex min-w-0 flex-col">
							{column.map((tenant) => {
								const isVacant = tenant.toLowerCase().includes('vacant')
								return (
									<span
										key={tenant}
										className={`border-b border-black/[0.06] py-2 font-['Montserrat'] text-[13px] leading-[18px] tracking-[0px] last:border-b-0 sm:text-[14px] sm:leading-5 ${
											isVacant ? 'font-normal text-[#8A8A8A]' : 'font-medium text-black'
										}`}
									>
										{tenant}
									</span>
								)
							})}
						</div>
					))}
				</div>
			</div>

			{/* Card fasilitas */}
			<div className="mt-4 rounded-lg border border-[#E2E2E2B2] bg-[#F3F3F3] px-4 py-3.5 sm:p-5">
				<p className="font-['Montserrat'] text-[10px] font-semibold uppercase leading-[15px] tracking-[1px] text-[#363636] sm:text-[11px] sm:leading-[16.5px] sm:tracking-[1.1px]">
					{t('common.facilities')}
				</p>
				<div className="mt-1.5 flex flex-col gap-1 sm:mt-5 sm:gap-2">
					{blok.facilities.map((facility) => {
						const icon = getFacilityIcon(facility)
						return (
							<div key={facility} className="flex items-center gap-1.5 sm:gap-2">
								<img
									src={icon}
									alt=""
									className="h-[14px] w-[14px] shrink-0 object-contain sm:h-[18px] sm:w-[18px]"
									aria-hidden="true"
								/>
								<span className="font-['Montserrat'] text-[12px] font-normal leading-[18px] tracking-[0px] text-black sm:text-[13px] sm:leading-[19.5px]">
									{facility}
								</span>
							</div>
						)
					})}
				</div>
			</div>
		</div>
	)
}

function FoodCourtPage() {
	const { t } = useTranslation()

	return (
		// pb: ruang untuk bar WhatsApp fixed (tampil sampai < lg) supaya footer tidak tertutup
		<div className="min-h-screen bg-obc-ivory pb-[130px] lg:pb-0">
			<LandingNavbar />

			{/* Hero: mobile hanya foto (teks pindah ke bawah foto), md+ teks di atas foto (rata kanan) */}
			<section className="hero-enter relative h-[360px] overflow-hidden min-[412px]:max-[767px]:h-[440px] md:h-auto md:min-h-[100svh]">
				<picture className="absolute inset-0 block">
					<source media="(max-width: 768px)" srcSet={heroImageMobile} />
					<img src={heroImage} alt="OBC Food Court" width={1120} height={1493} loading="eager" fetchPriority="high" decoding="async" className="hero-background-enter absolute inset-0 h-full w-full object-cover object-top min-[412px]:max-[499px]:object-[50%_35%] min-[500px]:max-[767px]:object-[50%_45%] md:object-center" />
				</picture>
				<div className="absolute inset-0 hidden bg-gradient-to-t from-obc-charcoal/60 via-obc-charcoal/10 to-transparent md:block" />
				<div className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-7 rounded-t-[28px] bg-obc-ivory md:hidden" />
				<div
					className="absolute right-0 top-0 hidden h-full w-[72%] max-w-[763.59px] md:block lg:w-[65%] xl:w-[58%] 2xl:w-[52%]"
					style={{
						background:
							'linear-gradient(270deg, #FAFAF2 0%, rgba(250, 250, 242, 0.9) 40.87%, rgba(250, 250, 242, 0.592749) 65.38%, rgba(250, 250, 242, 0) 90.87%)',
					}}
				/>

				<div className="hero-content-enter relative z-10 hidden min-h-[100svh] w-full items-center pb-12 pt-24 md:flex">
					<div className="mx-auto flex w-full max-w-[1246px] justify-end px-8 md:px-10">
						<div className="w-full max-w-[472px] text-black md:max-w-[380px] lg:max-w-[440px] xl:max-w-[472px]">
							<span className="inline-flex items-center gap-2 font-['Montserrat'] text-[12px] font-semibold uppercase leading-[16px] tracking-[1.4px] text-black lg:text-[14px]">
								<span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#000000]" />
								{t('units.foodCourt.category')}
							</span>
							<h1 className="mt-5 font-['Montserrat'] text-[40px] font-bold leading-[52px] tracking-[1.5px] text-black lg:text-[48px] lg:leading-[60px] xl:text-[56px] xl:leading-[70px]">
								{t('units.foodCourt.title')}
							</h1>
							<p className="mt-4 max-w-[400px] text-justify font-['Montserrat'] text-[16px] font-normal leading-[26px] tracking-[0.18px] text-black lg:text-[18px] lg:leading-[29.25px]">
								{t('units.foodCourt.desc')}
							</p>
						</div>
					</div>
				</div>
			</section>

			<LazySection minHeight={1800}>
			<ScrollReveal>
			<div className="mx-auto max-w-[1200px] md:px-8 lg:flex lg:items-stretch lg:gap-10">
				{/* Kolom kiri */}
				<div className="min-w-0 lg:w-2/3">
					{/* Tentang */}
					<section className="relative z-10 -mt-7 rounded-t-[28px] bg-obc-ivory px-5 pb-10 pt-8 min-[400px]:px-[30px] md:mt-0 md:rounded-none md:bg-transparent md:px-0 md:py-14">
						<div className="flex flex-col">
							<h1 className="order-1 text-center font-['Montserrat'] text-[22px] font-semibold leading-[30px] text-black md:hidden">
								{t('units.foodCourt.title')}
							</h1>
							<h2 className="order-3 mt-8 font-heading text-[18px] font-semibold text-[#000000] md:order-1 md:mt-0 md:text-[25px]">
								{t('units.foodCourt.aboutTitle')}
							</h2>
							<p className="order-4 mt-3 max-w-2xl text-justify align-middle font-['Montserrat'] text-[13px] font-normal leading-[22px] tracking-[0px] text-black md:order-2 md:mt-4 md:text-[16px] md:leading-[26px]">
								{t('units.foodCourt.aboutText')}
							</p>

							<div className="order-2 mb-8 mt-4 grid grid-cols-1 gap-4 md:order-3 md:mb-0 md:mt-8 md:flex md:flex-wrap md:items-center md:justify-start md:gap-x-12 md:gap-y-4 md:border-t md:border-obc-border md:pt-6">
								<div className="flex items-center justify-start gap-2 text-left">
									<img src={foodCourtIcon} alt="" className="h-5 w-5 shrink-0 object-contain" aria-hidden="true" />
									<div>
										<p className="font-['Montserrat'] text-[11px] font-semibold uppercase leading-[15.4px] tracking-[1.65px] text-[#41493D]">
											{t('common.location')} Food Court
										</p>
										<p className="flex flex-wrap justify-start gap-x-2 font-['Montserrat'] text-[14px] font-semibold leading-[19.6px] tracking-[0.56px] text-[#222022]">
											{AREA_LIST.map((area) => (
												<span key={area}>·{area}</span>
											))}
										</p>
									</div>
								</div>
								<div className="flex items-center justify-start gap-2 text-left">
									<img src={clockIcon} alt="" className="h-[18px] w-[18px] shrink-0 object-contain" aria-hidden="true" />
									<div>
										<p className="font-['Montserrat'] text-[11px] font-semibold uppercase leading-[15.4px] tracking-[1.65px] text-[#41493D]">
											{t('units.foodCourt.schedule')}
										</p>
										<p className="font-['Montserrat'] text-[14px] font-semibold leading-[19.6px] tracking-[0.56px] text-[#222022]">
											{t('units.foodCourt.workingHours')}
										</p>
									</div>
								</div>
							</div>
						</div>
					</section>

					{/* Blok per blok */}
					<section className="px-5 pb-14 min-[400px]:px-8 md:px-0">
						<div className="w-full">
							{BLOKS.map((blok, index) => (
								<BlokSection key={blok.name} blok={blok} index={index} />
							))}
						</div>
					</section>
				</div>

				{/* Kolom kanan (lg+): WhatsApp card sticky, mengikuti scroll sampai sebelum Galeri */}
				<aside className="hidden lg:block lg:w-1/3 lg:pt-14">
					<div className="sticky top-24 mb-12">
						<WhatsAppCard
							tenantSlug="food-court"
							className="lg:!w-full"
							title={t('units.foodCourt.whatsappCardTitle')}
							description={t('units.foodCourt.whatsappCardDesc')}
						/>
					</div>
				</aside>
			</div>
			</ScrollReveal>
			</LazySection>

			<UnitGallery
				images={GALLERY_IMAGES}
				mobileImages={GALLERY_MOBILE_IMAGES}
				unitName="OBC Food Court"
				badge={t('gallerySection.badge')}
				title={t('gallerySection.momentsFrom', { unit: t('units.foodCourt.title') })}
			/>

			<UnitLokasi
				title={t('common.locationOf', { unit: t('units.foodCourt.title') })}
				address="Jl. Rancabentang 1 No.12, Ciumbuleuit, Kec. Cidadap, Kota Bandung, Jawa Barat 40142"
				mapLabel="OBC Food Court"
				latitude={-6.87467}
				longitude={107.60724}
			/>

			<LazySection minHeight={600}>
			<ScrollReveal>
			<UnitBisnis excludeSlug="food-court" />
			</ScrollReveal>
			</LazySection>

			<LandingFooter />

			<div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.06] bg-white/95 px-4 pb-4 pt-3 shadow-[0px_-4px_12px_0px_rgba(0,0,0,0.08)] backdrop-blur-md lg:hidden">
				<div className="mx-auto w-full max-w-[720px]">
					<WhatsAppCard
						tenantSlug="food-court"
						variant="bar"
						title={t('units.foodCourt.whatsappCardTitle')}
						description={t('units.foodCourt.whatsappCardDesc')}
					/>
				</div>
			</div>
		</div>
	)
}

export default FoodCourtPage