import TransitionLink from '../../../components/common/TransitionLink'
import { useTranslation } from 'react-i18next'
import { ArrowRight } from 'lucide-react'
import lapangF1Image from '../../../assets/images/lapang/Lapang F1.webp'
import lapangF2Image from '../../../assets/images/lapang/Lapang F2.webp'
import lapangF1ImageMobile from '../../../assets/images/lapang/Lapang F1-mobile.webp'
import lapangF2ImageMobile from '../../../assets/images/lapang/Lapang F2-mobile.webp'
import medalIcon from '../../../assets/icon/iconstack.io - (Medal Ribbons Star).svg'
import targetArrowIcon from '../../../assets/icon/iconstack.io - (Target Arrow).svg'
import rosetteIcon from '../../../assets/icon/iconstack.io - (Rosette Discount Check).svg'

export default function TentangKami() {
	const { t } = useTranslation()
	return (
		<section
			className="home-section-gap flex md:min-h-[100svh] items-center overflow-hidden py-[clamp(40px,5svh,56px)] pt-[clamp(64px,8svh,80px)] md:pt-[clamp(80px,10svh,96px)] md:pb-[clamp(16px,2svh,32px)]"
			id="tentang"
		>
			<div className="mx-auto grid w-[calc(100%-60px)] max-w-[1280px] gap-[28px] md:w-[calc(100%-48px)] md:grid-cols-[1.15fr_1fr] md:items-center md:gap-10 lg:translate-y-4 lg:gap-[60px]">
				<div>
					<span className="mb-3 block font-['Montserrat'] text-[16px] font-semibold leading-[20px] tracking-normal text-black opacity-100 md:text-[18px] md:uppercase md:tracking-[1.4px] md:text-[#000000CC] md:opacity-80">
						{t('aboutSection.badge')}
					</span>
					<h2 className="max-w-[580px] font-['Montserrat'] text-[22px] font-semibold leading-[32px] tracking-normal text-[#000000] md:text-[36px] md:font-bold md:leading-[50px] md:tracking-[1.5px]">
						{t('aboutSection.title')}
					</h2>

					<p className="my-4 mb-3 max-w-[560px] font-body text-[13px] leading-[26px] text-justify text-black md:my-5 md:mb-3 md:leading-[1.7] md:text-[#6f6b6e]">
						{t('aboutSection.description')}
					</p>

					<div className="mb-7 hidden max-w-[560px] grid-cols-1 gap-6 md:grid md:grid-cols-2">
						<div className="flex flex-col items-start">
							<span className="mb-2 grid h-11 w-11 place-items-center rounded-lg bg-[#CDF178] text-[#000000] shadow-[0px_1px_1px_0px_#00000040]">
								<img src={targetArrowIcon} alt="" aria-hidden="true" className="h-[23px] w-[24px]" />
							</span>
							<h4 className="mb-1.5 font-heading text-[13px] font-semibold text-[#000000]">{t('aboutSection.visionTitle')}</h4>
							<p className="align-middle font-['Montserrat'] text-[12px] font-normal leading-[26px] tracking-[0px] text-[#6f6b6e] [text-align:justify]">
								{t('aboutSection.visionText')}
							</p>
						</div>
						<div className="flex flex-col items-start">
							<span className="mb-2 grid h-11 w-11 place-items-center rounded-lg bg-[#CDF178] text-[#000000] shadow-[0px_1px_1px_0px_#00000040]">
								<img src={rosetteIcon} alt="" aria-hidden="true" className="h-[23px] w-[24px]" />
							</span>
							<h4 className="mb-1.5 font-heading text-[13px] font-semibold text-[#000000]">{t('aboutSection.missionTitle')}</h4>
							<p className="align-middle font-['Montserrat'] text-[12px] font-normal leading-[26px] tracking-[0px] text-[#6f6b6e] [text-align:justify]">
								{t('aboutSection.missionText')}
							</p>
						</div>
					</div>

					
					<TransitionLink
						to="/tentang-kami"
						className="group inline-flex min-h-11 w-full max-w-full cursor-pointer items-center justify-end gap-3 font-['Montserrat'] text-right text-[13px] font-semibold leading-5 text-obc-green transition-colors hover:text-[#009D00] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-obc-green md:w-[min(600px,100%)] md:text-[14px] lg:text-[15px]"
					>
						<span className="relative inline-block after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:bg-[#CDF178] after:content-['']">
							{t('aboutSection.seeMore')}
						</span>
						<span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#CDF178] text-obc-green transition-colors group-hover:bg-obc-green group-hover:text-white">
							<ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
						</span>
					</TransitionLink>
				</div>

				<div className="relative order-first h-55 md:order-none md:h-[420px] md:min-h-0 lg:h-[480px] lg:min-h-[460px]">
					<picture className="absolute left-0 top-0 h-[82%] w-[56%] md:left-[6%] md:h-[78%] md:w-[56%] lg:left-[18%] lg:w-[45%]">
						<source media="(max-width: 768px)" srcSet={lapangF1ImageMobile} />
						<img className="h-full w-full rounded-full object-cover shadow-[0_8px_24px_rgba(52,49,51,0.08)]" src={lapangF1Image} alt="" aria-hidden="true" loading="lazy" decoding="async" />
					</picture>
					<picture className="absolute bottom-0 right-[7%] h-[68%] w-[56%] md:bottom-[10%] md:right-[6%] md:h-[60%] md:w-[50%] lg:right-[20%] lg:w-[38%]">
						<source media="(max-width: 768px)" srcSet={lapangF2ImageMobile} />
						<img className="h-full w-full rounded-full border-[4px] border-[#fffff7] object-cover shadow-[0_12px_36px_rgba(52,49,51,0.14)] md:border-[7px]" src={lapangF2Image} alt="" aria-hidden="true" loading="lazy" decoding="async" />
					</picture>
					<div className="absolute left-[52%] top-[53px] inline-flex items-center gap-2 rounded-[100px] bg-[#0040001A] p-1.5 text-black backdrop-blur md:left-auto md:right-0 md:top-5 md:p-2 lg:left-[52%] lg:right-auto lg:p-2.5">
						<span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[#004000] to-[#009D00] text-white lg:h-9 lg:w-9">
							<img src={medalIcon} alt="" aria-hidden="true" className="h-[20px] w-[20px] md:h-[22px] md:w-[22px]" />
						</span>
						<span className="font-body text-[14px] font-bold leading-[1.2] tracking-[0%] text-black md:text-[13px] lg:text-[16px]">{t('aboutSection.est')}</span>
					</div>
				</div>
			</div>
		</section>
	)
}