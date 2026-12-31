import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import * as Dialog from "@radix-ui/react-dialog";
import { BadgePercent, ChevronLeft, ChevronRight, ImageOff, X, ZoomIn, ZoomOut } from "lucide-react";
import { getMediaUrl } from "../../dashboard/v2/media/mediaService";
import SectionStatus from "../../../components/common/SectionStatus";
import { getPublicPromos, type PublicPromo } from "../../../services/publicPromoService";
import { InstagramLogo } from "../../../components/common/SocialIcons";

const AUTOPLAY_MS = 4500;
const SWIPE_THRESHOLD = 40;
const DEFAULT_RATIO = 0.72; // dipakai sebelum gambar selesai dimuat
const PEEK_PX = 70; // bagian kartu samping yang mengintip

// Lebar kartu mengikuti rasio gambar aktif, dibatasi tinggi panggung (--h) dan lebar layar
const cardWidth = (ratio: number) => `min(calc(var(--h) * ${ratio}), calc(100vw - 40px), 760px)`;

export default function PromoBanner() {
	const { t } = useTranslation();
	const [promos, setPromos] = useState<PublicPromo[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [loadFailed, setLoadFailed] = useState(false);
	const [promoIndex, setPromoIndex] = useState(0);
	const [isPaused, setIsPaused] = useState(false);
	const [touchStartX, setTouchStartX] = useState<number | null>(null);
	const [selectedPromo, setSelectedPromo] = useState<PublicPromo | null>(null);
	const [zoom, setZoom] = useState(1);
	// Rasio (lebar/tinggi) asli tiap gambar
	const [ratios, setRatios] = useState<Record<string, number>>({});
	// Gambar yang gagal dimuat, agar kartunya tidak tampil putih kosong
	const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

	const total = promos.length;
	const activePromo = promos[promoIndex];
	// Autoplay berhenti saat disorot, disentuh, atau saat detail gambar terbuka
	const isAutoplaying = total > 1 && !isPaused && selectedPromo === null;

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

	const goPrev = () => setPromoIndex((i) => (i - 1 + total) % total);
	const goNext = () => setPromoIndex((i) => (i + 1) % total);

	const openDetails = (promo: PublicPromo) => {
		setSelectedPromo(promo);
		setZoom(1);
	};

	// Posisi kartu relatif terhadap kartu aktif
	const getPosition = (index: number) => {
		if (index === promoIndex) return "active";
		if (index === (promoIndex - 1 + total) % total) return "prev";
		if (index === (promoIndex + 1) % total) return "next";
		return "hidden";
	};

	const positionClass = {
		active: "z-30 opacity-100",
		prev: "z-20 opacity-100 brightness-75",
		next: "z-20 opacity-100 brightness-75",
		hidden: "pointer-events-none z-10 opacity-0",
	};

	// Semua kartu memakai bingkai seukuran gambar aktif: potret berdampingan dengan potret, lanskap dengan lanskap
	const activeRatio = (activePromo && ratios[activePromo.id]) || DEFAULT_RATIO;
	const activeWidth = cardWidth(activeRatio);
	const activeHeight = `calc(${activeWidth} / ${activeRatio})`;

	// Kartu samping selalu mengintip selebar PEEK_PX di tepi kartu aktif
	const getTransform = (position: keyof typeof positionClass) => {
		// Urutan fungsi transform disamakan agar peralihannya mulus
		if (position === "active") return "translateX(0) scale(1) rotate(0deg)";
		if (position === "hidden") return "translateX(0) scale(0.7) rotate(0deg)";
		const offset = `calc(${activeWidth} * 0.075 + ${PEEK_PX}px)`;
		return position === "prev"
			? `translateX(calc(-1 * ${offset})) scale(0.85) rotate(-3deg)`
			: `translateX(${offset}) scale(0.85) rotate(3deg)`;
	};

	const header = (
		<div className="mb-6 text-center md:mb-8">
			<p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-obc-green/20 bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-obc-green shadow-sm sm:text-[11px]">
				<BadgePercent size={14} aria-hidden="true" />
				{t("promoBanner.eyebrow", "Penawaran OBC")}
			</p>
			<h2 className="mx-auto max-w-4xl font-heading text-2xl font-bold leading-[1.12] text-obc-green sm:text-3xl md:text-[40px]">
				{t("promoBanner.title")}
			</h2>
		</div>
	);

	const isEmpty = !isLoading && (loadFailed || total === 0);

	return (
		<section
			className="overflow-hidden bg-linear-to-b from-[#F7FAF2] to-[#EAF3DF] py-8 sm:py-10 md:px-6 md:py-14"
			aria-label="Promo OBC"
		>
			<style>{`@keyframes promo-progress { from { width: 0 } to { width: 100% } }`}</style>

			<div className="mx-auto w-[calc(100%-32px)] max-w-311.5 sm:w-[calc(100%-40px)]">
				{header}

				{isLoading ? (
					<div className="mx-auto h-[340px] w-[238px] animate-pulse rounded-2xl bg-[#dfe8d5] sm:h-[390px] sm:w-[280px] md:h-[440px] md:w-[320px]" />
				) : isEmpty ? (
					<SectionStatus
						icon={<BadgePercent size={18} aria-hidden="true" />}
						role={loadFailed ? "alert" : "status"}
						title={t(loadFailed ? "promoBanner.loadErrorTitle" : "promoBanner.emptyTitle")}
						description={t(loadFailed ? "promoBanner.loadErrorDescription" : "promoBanner.emptyDescription")}
					/>
				) : (
					<div className="mx-auto flex w-full max-w-5xl flex-col items-center">
						<div
							className="relative h-(--h) w-full [--h:340px] sm:[--h:390px] md:[--h:440px]"
							// Jeda hanya saat mouse di atas gambar; tombol next/prev tidak ikut menjeda
							onPointerOver={(e) => {
								if (e.pointerType === "mouse") setIsPaused((e.target as HTMLElement).closest("[data-card]") !== null);
							}}
							onPointerLeave={(e) => e.pointerType === "mouse" && setIsPaused(false)}
							onKeyDown={(e) => {
								if (total <= 1) return;
								if (e.key === "ArrowLeft") goPrev();
								if (e.key === "ArrowRight") goNext();
							}}
							onTouchStart={(e) => {
								setTouchStartX(e.touches[0].clientX);
								setIsPaused(true);
							}}
							onTouchEnd={(e) => {
								if (touchStartX !== null && total > 1) {
									const diff = touchStartX - e.changedTouches[0].clientX;
									if (Math.abs(diff) > SWIPE_THRESHOLD) {
										if (diff > 0) goNext();
										else goPrev();
									}
								}
								setTouchStartX(null);
								setIsPaused(false);
							}}
							onTouchCancel={() => {
								setTouchStartX(null);
								setIsPaused(false);
							}}
						>
							{promos.map((promo, index) => {
								const position = getPosition(index);
								const isActive = position === "active";
								const isFailed = !promo.bannerUrl || failedIds[promo.id];

								return (
									<button
										key={promo.id}
										type="button"
										tabIndex={isActive ? 0 : -1}
										aria-hidden={position === "hidden"}
										aria-label={isActive ? `Lihat detail promo ${promo.name}` : `Tampilkan promo ${promo.name}`}
										// Kartu samping digeser ke tengah dulu, kartu aktif membuka detail
										onClick={() => (isActive ? openDetails(promo) : setPromoIndex(index))}
										style={{ transform: getTransform(position) }}
										className={`group pointer-events-none absolute inset-0 flex items-center justify-center outline-none transition-[transform,opacity,filter] duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none ${positionClass[position]}`}
									>
										{/* Ukuran bingkai ikut dianimasikan saat berganti antara potret dan lanskap */}
										<span
											data-card
											style={{ width: activeWidth, height: activeHeight }}
											className={`relative block overflow-hidden rounded-2xl bg-[#dfe8d5] transition-[width,height] duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none ring-4 ring-white shadow-[0_20px_45px_rgba(31,51,32,0.22)] group-focus-visible:ring-[#CDF178] ${position === "hidden" ? "" : "pointer-events-auto"} ${isActive ? "cursor-zoom-in" : "cursor-pointer"}`}
										>
											{/* Semua gambar dimuat sejak awal agar tidak muncul mendadak saat bergeser */}
											{isFailed ? (
												<span className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-xs font-bold text-obc-green">
													<ImageOff size={28} aria-hidden="true" />
													{t("promoBanner.imageError", "Gambar belum bisa dimuat")}
												</span>
											) : (
												<img
													src={getMediaUrl(promo.bannerUrl!)}
													alt=""
													decoding="async"
													onLoad={(e) => {
														const { naturalWidth, naturalHeight } = e.currentTarget;
														if (naturalHeight) setRatios((prev) => ({ ...prev, [promo.id]: naturalWidth / naturalHeight }));
													}}
													onError={() => setFailedIds((prev) => ({ ...prev, [promo.id]: true }))}
													// Kartu aktif rasionya sama persis, jadi tidak terpotong; kartu samping dipotong rapi mengisi bingkai
													className="absolute inset-0 h-full w-full object-cover"
												/>
											)}
											{isActive && (
												<span className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-[#111c15]/70 text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
													<ZoomIn size={17} aria-hidden="true" />
												</span>
											)}
										</span>
									</button>
								);
							})}

							{total > 1 && (
								<>
									<CarouselButton label={t("promoBanner.previous", "Promo sebelumnya")} onClick={goPrev} className="left-0">
										<ChevronLeft size={20} />
									</CarouselButton>
									<CarouselButton label={t("promoBanner.next", "Promo berikutnya")} onClick={goNext} className="right-0">
										<ChevronRight size={20} />
									</CarouselButton>
								</>
							)}
						</div>

						<p className="mt-5 line-clamp-1 text-center font-heading text-base font-bold text-obc-charcoal sm:text-lg">
							{activePromo?.name}
						</p>

						{total > 1 && (
							<div className="mt-3 flex justify-center gap-2">
								{promos.map((promo, index) => (
									<button
										key={promo.id}
										type="button"
										aria-label={`Tampilkan promo ${index + 1}`}
										aria-current={index === promoIndex ? "true" : undefined}
										onClick={() => setPromoIndex(index)}
										className={`h-2 overflow-hidden rounded-full bg-[#BFD8B7] transition-all duration-300 ${index === promoIndex ? "w-10" : "w-2 hover:bg-obc-green"}`}
									>
										{/* Indikator waktu menuju promo berikutnya */}
										{index === promoIndex && (
											<span
												key={promoIndex} // animasi selalu mulai dari nol tiap ganti promo
												className="block h-full w-full bg-obc-green"
												style={{
													animation: `promo-progress ${AUTOPLAY_MS}ms linear forwards`,
													// Saat dijeda, isi bar berhenti di tempat lalu lanjut lagi
													animationPlayState: isAutoplaying ? "running" : "paused",
												}}
												onAnimationEnd={goNext}
											/>
										)}
									</button>
								))}
							</div>
						)}

						<a
							href="https://instagram.com/obcgroup.bdg"
							target="_blank"
							rel="noreferrer"
							// Tanda "!" mencegah warna teks tertimpa CSS global untuk tag <a>
							className="group mt-6 inline-flex items-center gap-3 rounded-full border border-obc-green/15 bg-white py-1.5 pl-1.5 pr-5 text-[13px] font-bold text-obc-green! shadow-[0_8px_20px_rgba(31,51,32,0.12)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(31,51,32,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-obc-green"
						>
							<span className="grid size-9 place-items-center rounded-full bg-linear-to-tr from-[#FEDA75] via-[#D62976] to-[#4F5BD5] text-white">
								<InstagramLogo className="size-4.5" />
							</span>
							{t("promoBanner.instagram", "Lihat Instagram OBC")}
							<ChevronRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
						</a>
					</div>
				)}
			</div>

			<Dialog.Root open={selectedPromo !== null} onOpenChange={(open) => !open && setSelectedPromo(null)}>
				<Dialog.Portal>
					<Dialog.Overlay className="fixed inset-0 z-100 bg-[#0d1711]/85 backdrop-blur-sm" />
					<Dialog.Content
						className="fixed inset-0 z-101 flex items-center justify-center overflow-auto p-3 focus:outline-none sm:p-6"
						onPointerDown={(e) => {
							if (e.target === e.currentTarget) setSelectedPromo(null);
						}}
					>
						<Dialog.Title className="sr-only">Gambar promo {selectedPromo?.name ?? ""}</Dialog.Title>
						<Dialog.Description className="sr-only">
							Gunakan tombol zoom untuk memperbesar atau memperkecil gambar.
						</Dialog.Description>
						{selectedPromo?.bannerUrl && (
							<img
								src={getMediaUrl(selectedPromo.bannerUrl)}
								alt={selectedPromo.name}
								style={{ transform: `scale(${zoom})` }}
								className="max-h-[calc(100dvh-140px)] max-w-[calc(100vw-24px)] select-none rounded-lg object-contain transition-transform duration-200 sm:max-w-[calc(100vw-48px)]"
								draggable={false}
							/>
						)}
						<Dialog.Close
							aria-label="Tutup gambar"
							className="fixed right-4 top-4 grid size-10 place-items-center rounded-full border border-white/20 bg-[#111c15]/75 text-white shadow-lg backdrop-blur hover:bg-[#111c15] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d9f99d]"
						>
							<X size={18} />
						</Dialog.Close>
						<div className="fixed bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#111c15]/75 p-1.5 text-white backdrop-blur">
							<ZoomButton label="Perkecil gambar" disabled={zoom <= 1} onClick={() => setZoom((v) => Math.max(1, v - 0.25))}>
								<ZoomOut size={17} />
							</ZoomButton>
							<span className="w-12 text-center text-xs font-bold">{Math.round(zoom * 100)}%</span>
							<ZoomButton label="Perbesar gambar" disabled={zoom >= 3} onClick={() => setZoom((v) => Math.min(3, v + 0.25))}>
								<ZoomIn size={17} />
							</ZoomButton>
						</div>
					</Dialog.Content>
				</Dialog.Portal>
			</Dialog.Root>
		</section>
	);
}

function CarouselButton({
	label,
	className,
	children,
	onClick,
}: {
	label: string;
	className: string;
	children: ReactNode;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			onClick={onClick}
			className={`absolute top-1/2 z-40 hidden size-11 -translate-y-1/2 place-items-center rounded-full border border-obc-border bg-white text-obc-green shadow-md transition hover:bg-obc-green hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-obc-green sm:grid ${className}`}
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
	children: ReactNode;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			disabled={disabled}
			onClick={onClick}
			className="grid size-9 place-items-center rounded-full hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d9f99d]"
		>
			{children}
		</button>
	);
}