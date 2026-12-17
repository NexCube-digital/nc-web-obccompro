import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Dialog from "@radix-ui/react-dialog";
import {
	BadgePercent,
	CalendarDays,
	ChevronLeft,
	ChevronRight,
	X,
	ZoomIn,
	ZoomOut,
} from "lucide-react";
import { getMediaUrl } from "../../dashboard/v2/media/mediaService";
import SectionStatus from "../../../components/common/SectionStatus";
import { getPublicPromos, type PublicPromo } from "../../../services/publicPromoService";

function formatPromoDate(value: string) {
	return new Date(value).toLocaleDateString("id-ID", {
		day: "numeric",
		month: "long",
		year: "numeric",
	});
}

export default function PromoBanner() {
	const { t } = useTranslation();
	const [promos, setPromos] = useState<PublicPromo[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [loadFailed, setLoadFailed] = useState(false);
	const [promoIndex, setPromoIndex] = useState(0);
	const [previousPromoIndex, setPreviousPromoIndex] = useState<number | null>(null);
	const [preloadPromoIndex, setPreloadPromoIndex] = useState<number | null>(null);
	const [isPromoHovered, setIsPromoHovered] = useState(false);
	const [promoTouchStartX, setPromoTouchStartX] = useState<number | null>(null);
	const [selectedPromo, setSelectedPromo] = useState<PublicPromo | null>(null);
	const [zoom, setZoom] = useState(1);
	const nextPromoIndex = promos.length ? (promoIndex + 1) % promos.length : 0;
	const openPromoDetails = (promo: PublicPromo) => {
		setSelectedPromo(promo);
		setZoom(1);
	};
	const closePromoDetails = () => {
		setSelectedPromo(null);
		setZoom(1);
	};

	useEffect(() => {
		const controller = new AbortController();
		getPublicPromos(controller.signal)
			.then(setPromos)
			.catch(() => {
				if (!controller.signal.aborted) setLoadFailed(true);
			})
			.finally(() => {
				if (!controller.signal.aborted) setIsLoading(false);
			});
		return () => controller.abort();
	}, []);

	const selectPromo = (index: number) => {
		if (index === promoIndex) return;
		setPreviousPromoIndex(promoIndex);
		setPromoIndex(index);
		setPreloadPromoIndex(null);
	};
	const goPrev = () => selectPromo((promoIndex - 1 + promos.length) % promos.length);
	const goNext = () => selectPromo(nextPromoIndex);

	useEffect(() => {
		if (isPromoHovered || promos.length <= 1) return;
		const nextIndex = (promoIndex + 1) % promos.length;
		const preloadTimer = window.setTimeout(() => setPreloadPromoIndex(nextIndex), 3800);
		const advanceTimer = window.setTimeout(() => {
			setPreviousPromoIndex(promoIndex);
			setPromoIndex(nextIndex);
			setPreloadPromoIndex(null);
		}, 4500);
		return () => {
			window.clearTimeout(preloadTimer);
			window.clearTimeout(advanceTimer);
		};
	}, [isPromoHovered, promoIndex, promos.length]);

	useEffect(() => {
		if (previousPromoIndex === null) return;
		const timer = window.setTimeout(() => setPreviousPromoIndex(null), 700);
		return () => window.clearTimeout(timer);
	}, [promoIndex, previousPromoIndex]);

	if (!isLoading && (loadFailed || promos.length === 0)) {
		return (
			<section className="home-promo-empty bg-obc-ivory py-4 sm:py-5 md:px-6 md:py-6" aria-label="Promo OBC">
				<div className="mx-auto w-[calc(100%-32px)] max-w-311.5 sm:w-[calc(100%-40px)]">
					<div className="mb-4 md:mb-5 md:px-1">
						<p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-obc-green sm:text-[11px]">
							<BadgePercent size={14} />
							Penawaran OBC
						</p>
						<h2 className="font-heading text-xl font-bold leading-tight text-obc-charcoal sm:text-2xl md:text-3xl">
							{t("promoBanner.title")}
						</h2>
					</div>
					<SectionStatus
						icon={<BadgePercent size={18} aria-hidden="true" />}
						role={loadFailed ? "alert" : "status"}
						title={t(loadFailed ? "promoBanner.loadErrorTitle" : "promoBanner.emptyTitle")}
						description={t(loadFailed ? "promoBanner.loadErrorDescription" : "promoBanner.emptyDescription")}
					/>
				</div>
			</section>
		);
	}

	return (
		<section className="bg-obc-ivory py-7 sm:py-9 md:px-6 md:py-12" aria-label="Promo OBC">
			<div className="mx-auto w-[calc(100%-32px)] max-w-311.5 sm:w-[calc(100%-40px)]">
				<div className="mb-4 flex items-end justify-between gap-4 md:mb-5 md:px-1">
					<div>
						<p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-obc-green sm:text-[11px]">
							<BadgePercent size={14} />
							Penawaran OBC
						</p>
						<h2 className="font-heading text-xl font-bold leading-tight text-obc-charcoal sm:text-2xl md:text-3xl">
							{t("promoBanner.title")}
						</h2>
					</div>
					{promos.length > 1 && !isLoading && (
						<div className="hidden gap-2 sm:flex">
							<CarouselButton label="Promo sebelumnya" onClick={goPrev}>
								<ChevronLeft size={18} />
							</CarouselButton>
							<CarouselButton label="Promo berikutnya" onClick={goNext}>
								<ChevronRight size={18} />
							</CarouselButton>
						</div>
					)}
				</div>

				{isLoading ? (
					<div className="aspect-[1.35/1] animate-pulse rounded-2xl bg-[#e8ede3] sm:aspect-2/1 lg:aspect-1200/460" />
				) : (
					<>
						<div
							className="group relative aspect-[1.35/1] w-full overflow-hidden rounded-2xl bg-[#163321] shadow-[0_16px_38px_rgba(27,52,32,0.2)] sm:aspect-2/1 sm:rounded-[22px] lg:aspect-1200/460"
							onMouseEnter={() => {
								setIsPromoHovered(true);
								setPreloadPromoIndex(null);
							}}
							onMouseLeave={() => setIsPromoHovered(false)}
							onTouchStart={(event) => {
								setPromoTouchStartX(event.touches[0].clientX);
								setIsPromoHovered(true);
								setPreloadPromoIndex(null);
							}}
							onTouchEnd={(event) => {
								if (promoTouchStartX !== null) {
									const difference = promoTouchStartX - event.changedTouches[0].clientX;
									if (Math.abs(difference) > 40) {
										if (difference > 0) goNext();
										else goPrev();
									}
									setPromoTouchStartX(null);
								}
								setIsPromoHovered(false);
							}}
						>
							<div
								className="flex h-full transition-transform duration-700 ease-in-out"
								style={{
									width: `${promos.length * 100}%`,
									transform: `translateX(-${(promoIndex * 100) / promos.length}%)`,
								}}
							>
								{promos.map((promo, index) => {
									const shouldRender = index === promoIndex || index === previousPromoIndex || index === preloadPromoIndex;
									return (
										<div
											key={promo.id}
											role="button"
											tabIndex={index === promoIndex ? 0 : -1}
											aria-label={`Lihat detail gambar promo ${promo.name}`}
											title="Klik untuk melihat detail gambar"
											onClick={() => openPromoDetails(promo)}
											onKeyDown={(event) => {
												if (event.key === "Enter" || event.key === " ") {
													event.preventDefault();
													openPromoDetails(promo);
												}
											}}
											className="relative h-full shrink-0 cursor-zoom-in overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#d9f99d]"
											style={{ width: `${100 / promos.length}%` }}
										>
											<div className="absolute inset-0 bg-[linear-gradient(120deg,#173322_0%,#355b31_58%,#73803a_100%)]" />
											{shouldRender && promo.bannerUrl && (
												<img src={getMediaUrl(promo.bannerUrl)} alt="" loading={index === promoIndex || index === preloadPromoIndex ? "eager" : "lazy"} decoding="async" onError={(event) => { event.currentTarget.style.display = "none" }} className="absolute inset-0 h-full w-full object-cover object-center" />
											)}
											<div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(13,31,20,0.94)_0%,rgba(17,39,23,0.8)_48%,rgba(16,35,22,0.2)_100%)]" />
											{shouldRender && (
											<div className="relative z-10 flex h-full flex-col justify-between px-5 pt-5 pb-8 text-white sm:px-8 sm:py-7 md:px-11 md:py-9">
												<div className="max-w-[72%] sm:max-w-[66%]">
													<div className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/20 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[#d9f99d] backdrop-blur-sm sm:text-[10px]">
														<BadgePercent size={12} /> Promo aktif
													</div>
													<h3 className="mt-2 line-clamp-2 font-heading text-lg font-bold leading-tight sm:mt-3 sm:text-2xl md:text-4xl">{promo.name}</h3>
												</div>
												<div className="inline-flex items-center gap-2 text-[9px] font-medium text-white/75 sm:text-[11px]">
													<CalendarDays size={14} className="shrink-0 text-[#d9f99d]" />
													<span>Berlaku hingga {formatPromoDate(promo.endDate)}</span>
												</div>
											</div>
										)}
									</div>
									);
								})}
							</div>
				<Dialog.Root
					open={selectedPromo !== null}
					onOpenChange={(open) => {
						if (!open) closePromoDetails();
					}}
				>
					<Dialog.Portal>
						<Dialog.Overlay className="fixed inset-0 z-100 bg-[#0d1711]/85 backdrop-blur-sm" />
						<Dialog.Content
							className="fixed inset-0 z-101 flex items-center justify-center overflow-auto p-3 focus:outline-none sm:p-6"
							onPointerDown={(event) => {
								if (event.target === event.currentTarget) closePromoDetails();
							}}
						>
							<Dialog.Title className="sr-only">
								Gambar promo {selectedPromo?.name ?? ""}
							</Dialog.Title>
							<Dialog.Description className="sr-only">
								Gunakan tombol zoom untuk memperbesar atau memperkecil gambar.
							</Dialog.Description>
							{selectedPromo?.bannerUrl && (
								<img
									src={getMediaUrl(selectedPromo.bannerUrl)}
									alt={selectedPromo.name}
									style={{ transform: `scale(${zoom})` }}
									className="max-h-[calc(100dvh-140px)] max-w-[calc(100vw-24px)] select-none object-contain transition-transform duration-200 sm:max-w-[calc(100vw-48px)]"
									draggable={false}
								/>
							)}
							<Dialog.Close asChild>
								<button
									type="button"
									aria-label="Tutup gambar"
									title="Tutup"
									onClick={closePromoDetails}
									className="absolute right-4 top-4 grid size-10 place-items-center rounded-full border border-white/20 bg-[#111c15]/75 text-white shadow-lg backdrop-blur transition hover:bg-[#111c15] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d9f99d]"
								>
									<X size={18} />
								</button>
							</Dialog.Close>
							<div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
								<ZoomButton
									label="Perkecil gambar"
									disabled={zoom <= 1}
									onClick={() => setZoom((value) => Math.max(1, value - 0.25))}
								>
									<ZoomOut size={17} />
								</ZoomButton>
								<ZoomButton
									label="Perbesar gambar"
									disabled={zoom >= 3}
									onClick={() => setZoom((value) => Math.min(3, value + 0.25))}
								>
									<ZoomIn size={17} />
								</ZoomButton>
							</div>
						</Dialog.Content>
					</Dialog.Portal>
				</Dialog.Root>
							{promos.length > 1 && (
								<div className="absolute inset-x-0 bottom-0 z-20 flex justify-center gap-1.5 pb-2.5 sm:pb-3">
									{promos.map((promo, index) => <button key={promo.id} type="button" aria-label={`Tampilkan promo ${index + 1}`} aria-current={index === promoIndex ? "true" : undefined} onClick={() => selectPromo(index)} className={`h-1.5 rounded-full transition-all duration-300 ${index === promoIndex ? "w-7 bg-[#d9f99d]" : "w-1.5 bg-white/55 hover:bg-white"}`} />)}
								</div>
							)}
						</div>
					</>
				)}
			</div>
		</section>
	);
}

function CarouselButton({
	label,
	children,
	onClick,
}: {
	label: string;
	children: React.ReactNode;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			onClick={onClick}
			className="grid size-9 shrink-0 place-items-center rounded-full border border-obc-border bg-white text-obc-green shadow-sm transition hover:border-obc-green hover:bg-[#F3F8E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-obc-green sm:size-10"
		>
			{children}
		</button>
	);
}

function ZoomButton({
	label,
	disabled,
	onClick,
	children,
}: {
	label: string;
	disabled: boolean;
	onClick: () => void;
	children: React.ReactNode;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			disabled={disabled}
			onClick={onClick}
			className="grid size-10 place-items-center rounded-lg border border-white/25 bg-[#111c15]/75 text-white shadow-lg backdrop-blur transition hover:bg-[#111c15] disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d9f99d]"
		>
			{children}
		</button>
	);
}