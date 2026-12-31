import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, Clock3, CreditCard, FileText, MapPin, Receipt, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { sportService, type BookingCalendarItem, type BookingStatus, type MembershipPackage, type ResourceAvailability, type SportBookingDetails, type SportType } from "../../services/sport/SportService";
import { invoiceService } from "../../services/admin/invoiceService";
import type { CourtResource } from "../../services/sport/courtService";
import { formatBookingDate as formatDate, formatIdDateTime as formatDateTime, formatIdr as formatMoney } from "../../../../utils/formatters";
import BookingUpdateModal from "./BookingUpdateModal";
import DetailDisclosure from "./BookingDetailDisclosure";

type Props = {
	resource: CourtResource;
	slot: ResourceAvailability["slots"][number];
	bookings: BookingCalendarItem[];
	date: string;
	sportType: SportType;
	onClose: () => void;
	onBookingChanged: () => void;
};

type BookingDetailResult = {
	booking: BookingCalendarItem;
	detail: SportBookingDetails | null;
	error: string | null;
};

type MembershipRescheduleStatus = "idle" | "loading" | "available" | "used" | "error";

const bookingStatusLabels: Record<BookingStatus, string> = {
	unpaid: "Belum dibayar",
	dp_paid: "DP dibayar",
	fully_paid: "Lunas",
	completed: "Selesai",
	cancelled: "Dibatalkan",
	expired: "Kedaluwarsa",
	refund_requested: "Refund diajukan",
	refunded: "Direfund",
};

const bookingStatusClasses: Record<BookingStatus, string> = {
	unpaid: "bg-[#FBF0D3] text-[#8A6100]",
	dp_paid: "bg-[#EBEEDC] text-[#404F14]",
	fully_paid: "bg-[#E7F5D0] text-[#1F3320]",
	completed: "bg-[#CDF178] text-[#1F3320]",
	cancelled: "bg-[#FDF2F2] text-[#B42318]",
	expired: "bg-[#F1EFE8] text-obc-muted",
	refund_requested: "bg-[#FDF2F2] text-[#B42318]",
	refunded: "bg-[#F1EFE8] text-obc-muted",
};

const slotStatusLabels: Record<ResourceAvailability["slots"][number]["status"], string> = {
	available: "Tersedia",
	booked: "Terisi",
	locked: "Sedang diproses",
	maintenance: "Perawatan",
	closed: "Tutup",
};

const humanize = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

const isFullDayBooking = (detail: SportBookingDetails | null) =>
	Boolean(detail?.notes?.includes("[FULL_DAY]"));

const isMembershipInvoice = (detail: SportBookingDetails | null) =>
	Boolean(detail?.notes?.includes("Invoice membership"));

const isMembershipRescheduleWithinWindow = (detail: SportBookingDetails | null) =>
	Boolean(detail && new Date(`${detail.bookingDate}T${detail.startTime}:00`).getTime() - Date.now() >= 48 * 60 * 60 * 1000);

const getMembershipRescheduleMessage = (
	status: MembershipRescheduleStatus,
	withinWindow: boolean,
	loadingPackage: boolean,
) => {
	if (status === "used") return "Jatah reschedule satu kali untuk seluruh invoice ini sudah digunakan. Sesi lain tidak dapat diubah.";
	if (!withinWindow) return "Batas reschedule sudah lewat. Perubahan harus dilakukan minimal 48 jam sebelum jadwal awal (H-2).";
	if (status === "error") return "Jatah reschedule belum dapat diverifikasi. Muat ulang detail untuk memeriksa.";
	if (status === "loading" || loadingPackage) return "Memeriksa jatah dan ketentuan paket membership...";
	if (status === "available") return "Jatah satu kali masih tersedia untuk seluruh sesi pada invoice ini. Berlaku minimal 48 jam sebelum jadwal awal.";
	return "Jatah reschedule berlaku satu kali untuk seluruh sesi pada invoice ini.";
};

type MembershipPackageDetails = Pick<MembershipPackage, "name" | "dayOption" | "equipmentOption" | "startTime" | "endTime" | "totalSessions" | "validityDays">;

function parseMembershipPackageDetails(value: string): MembershipPackageDetails | null {
	try {
		const parsed: unknown = JSON.parse(value);
		if (typeof parsed !== "object" || parsed === null) return null;
		const packageData = parsed as Record<string, unknown>;
		if (typeof packageData.name !== "string") return null;
		const dayOption = packageData.dayOption;
		if (dayOption !== "no_preference" && dayOption !== "weekday" && dayOption !== "weekend") return null;
		const equipmentOption = packageData.equipmentOption;
		return {
			name: packageData.name,
			dayOption,
			equipmentOption: equipmentOption === "with_equipment" || equipmentOption === "without_equipment" || equipmentOption === "bundling_mizone" ? equipmentOption : "no_preference",
			startTime: typeof packageData.startTime === "string" ? packageData.startTime : null,
			endTime: typeof packageData.endTime === "string" ? packageData.endTime : null,
			totalSessions: typeof packageData.totalSessions === "number" ? packageData.totalSessions : 0,
			validityDays: typeof packageData.validityDays === "number" ? packageData.validityDays : 0,
		};
	} catch {
		return null;
	}
}

export default function BookingDetailModal({ resource, slot, bookings, date, sportType, onClose, onBookingChanged }: Props) {
	const navigate = useNavigate();
	const [details, setDetails] = useState<BookingDetailResult[]>([]);
	const [expandedDetails, setExpandedDetails] = useState<Record<string, boolean>>({});
	const [loading, setLoading] = useState(bookings.length > 0);
	const [membershipRescheduleStatus, setMembershipRescheduleStatus] = useState<MembershipRescheduleStatus>("idle");
	const [membershipPackageDetails, setMembershipPackageDetails] = useState<MembershipPackageDetails | null>(null);
	const [loadingMembershipPackage, setLoadingMembershipPackage] = useState(false);
	const [checkingAvailability, setCheckingAvailability] = useState(false);
	const [rescheduleTarget, setRescheduleTarget] = useState<{ booking: BookingCalendarItem; detail: SportBookingDetails } | null>(null);
	const fullDayDetail = details.find(({ detail }) => isFullDayBooking(detail))?.detail;
	const membershipInvoiceNumber = details
		.find(({ detail }) => isMembershipInvoice(detail))
		?.detail?.notes?.match(/\bINV-\d{6}-\d{6}\b/)?.[0] ?? "";
	const membershipBookingNote = details.find(({ detail }) => isMembershipInvoice(detail))?.detail?.notes ?? "";
	const packageSnapshot = membershipBookingNote.match(/\[MEMBERSHIP_PACKAGE\](.*?)\[\/MEMBERSHIP_PACKAGE\]/s)?.[1] ?? "";
	const packageSnapshotDetails = packageSnapshot ? parseMembershipPackageDetails(packageSnapshot) : null;
	const membershipPackageName = packageSnapshotDetails?.name
		?? membershipBookingNote.match(/^Invoice membership\s+(.+?)\s+INV-\d{6}-\d{6}\b/)?.[1]
		?? "";
	const toggleDetail = (bookingId: string, section: string) => {
		const key = `${bookingId}:${section}`;
		setExpandedDetails((current) => ({ ...current, [key]: !(current[key] ?? true) }));
	};

	useEffect(() => {
		let active = true;
		if (bookings.length === 0) return;
		Promise.all(bookings.map(async (booking): Promise<BookingDetailResult> => {
			try {
				const detail = await sportService.getBookingDetails(booking.id);
				return { booking, detail, error: null };
			} catch (error) {
				return { booking, detail: null, error: error instanceof Error ? error.message : "Detail booking gagal dimuat." };
			}
		})).then((results) => {
			if (active) setDetails(results);
		}).finally(() => {
			if (active) setLoading(false);
		});

		return () => { active = false; };
	}, [bookings]);

	useEffect(() => {
		let active = true;
		if (!membershipInvoiceNumber) {
			setMembershipRescheduleStatus("idle");
			return;
		}
		setMembershipRescheduleStatus("loading");
		void sportService.getBookingsByInvoiceNumber(membershipInvoiceNumber)
			.then((relatedBookings) => {
				if (!active) return;
				setMembershipRescheduleStatus(
					relatedBookings.some((item) => item.notes?.includes("[Reschedule dari booking "))
						? "used"
						: "available",
				);
			})
			.catch(() => {
				if (active) setMembershipRescheduleStatus("error");
			});
		return () => { active = false; };
	}, [membershipInvoiceNumber]);

	useEffect(() => {
		let active = true;
		if (!membershipPackageName) {
			setMembershipPackageDetails(null);
			setLoadingMembershipPackage(false);
			return;
		}
		setLoadingMembershipPackage(true);
		if (packageSnapshotDetails) {
			setMembershipPackageDetails(packageSnapshotDetails);
			setLoadingMembershipPackage(false);
			return;
		}
		void Promise.all([
			sportService.getMembershipPackages({ page: 1, limit: 100 }),
			invoiceService.getInvoiceList(),
		]).then(([{ data: packages }, invoices]) => {
				if (!active) return;
				const bookingDetail = details.find(({ detail }) => isMembershipInvoice(detail))?.detail;
				const bookingDay = bookingDetail ? new Date(`${bookingDetail.bookingDate}T00:00:00`).getDay() : -1;
				const bookingIsWeekend = bookingDay === 0 || bookingDay === 6;
				const toMinutes = (time: string) => {
					const [hours, minutes] = time.split(":").map(Number);
					return (hours ?? 0) * 60 + (minutes ?? 0);
				};
				const candidates = packages.filter((item) => {
					if (item.name !== membershipPackageName) return false;
					if (item.dayOption === "weekday" && bookingIsWeekend) return false;
					if (item.dayOption === "weekend" && !bookingIsWeekend) return false;
					if (bookingDetail && item.startTime && toMinutes(bookingDetail.startTime) < toMinutes(item.startTime)) return false;
					if (bookingDetail && item.endTime) {
						const packageEnd = item.endTime === "24:00" ? 1440 : toMinutes(item.endTime);
						if (toMinutes(bookingDetail.endTime) > packageEnd) return false;
					}
					return true;
				});
				const invoice = invoices.find((item) => item.invoiceNumber === membershipInvoiceNumber);
				const packagePrice = invoice?.priceBreakdown?.find((item) => item.name === membershipPackageName)?.subtotal;
				const membershipPackage = candidates.find((item) => item.memberPrice === packagePrice) ?? candidates[0];
				setMembershipPackageDetails(membershipPackage ? {
					name: membershipPackage.name,
					dayOption: membershipPackage.dayOption,
					equipmentOption: membershipPackage.equipmentOption,
					startTime: membershipPackage.startTime,
					endTime: membershipPackage.endTime,
					totalSessions: membershipPackage.totalSessions,
					validityDays: membershipPackage.validityDays,
				} : null);
			})
			.catch(() => {
				if (active) setMembershipPackageDetails(null);
			})
			.finally(() => {
				if (active) setLoadingMembershipPackage(false);
			});
		return () => { active = false; };
	}, [membershipPackageName, membershipInvoiceNumber, packageSnapshot]);

	const createInvoiceForSlot = async () => {
		setCheckingAvailability(true);
		try {
			const availability = await sportService.getResourceAvailability(resource.id, date, false);
			const currentSlot = availability.slots.find((item) => item.startTime === slot.startTime && item.endTime === slot.endTime);
			if (!currentSlot?.available || currentSlot.status !== "available") {
				toast.error("Slot sudah tidak tersedia. Muat ulang jadwal dan pilih slot lain.");
				return;
			}
			navigate("/admin/invoices", {
				state: {
					bookingInvoiceDraft: {
						resourceId: resource.id,
						bookingDate: date,
						startTime: slot.startTime,
						endTime: slot.endTime,
						sportType,
					},
				},
			});
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Ketersediaan slot gagal diperiksa.");
		} finally {
			setCheckingAvailability(false);
		}
	};

	return (
		<>
		<div className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-black/45 p-3 sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
			<section role="dialog" aria-modal="true" aria-labelledby="booking-detail-title" className="my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-obc-border bg-white shadow-2xl sm:max-h-[calc(100dvh-2.5rem)]">
				<header className="flex shrink-0 items-start justify-between gap-4 border-b border-obc-border px-5 py-4 sm:px-6">
					<div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-obc-green">Detail booking</p><h2 id="booking-detail-title" className="mt-1 truncate font-heading text-lg font-bold text-obc-charcoal sm:text-xl">{resource.name}</h2><p className="mt-1 flex items-center gap-1.5 text-[12px] text-obc-muted"><MapPin size={13} />{resource.location?.name ?? "Lokasi belum diatur"}</p></div>
					<button type="button" aria-label="Tutup detail booking" onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-lg text-obc-muted transition-colors hover:bg-obc-ivory hover:text-obc-charcoal"><X size={18} /></button>
				</header>

				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
					<div className="grid gap-3 rounded-lg bg-[#F3F8E8] p-4 sm:grid-cols-3">
						<div className="flex items-start gap-2"><CalendarDays size={15} className="mt-0.5 shrink-0 text-obc-green" /><div><p className="text-[10px] text-obc-muted">Tanggal</p><p className="mt-0.5 text-[12px] font-semibold text-obc-charcoal">{formatDate(date)}</p></div></div>
						<div className="flex items-start gap-2"><Clock3 size={15} className="mt-0.5 shrink-0 text-obc-green" /><div><p className="text-[10px] text-obc-muted">{fullDayDetail ? "Waktu full booking" : "Waktu"}</p><p className="mt-0.5 text-[12px] font-semibold text-obc-charcoal">{fullDayDetail ? `${fullDayDetail.startTime}–${fullDayDetail.endTime}` : `${slot.startTime}–${slot.endTime}`}</p></div></div>
						<div><p className="text-[10px] text-obc-muted">Status slot</p><p className="mt-0.5 text-[12px] font-semibold text-obc-charcoal">{slotStatusLabels[slot.status]}</p></div>
					</div>

					{loading ? <p role="status" className="py-10 text-center text-[13px] text-obc-muted">Memuat rincian booking dan pembayaran...</p> : details.length === 0 ? <div className="mt-4 rounded-lg border border-obc-border bg-[#FDFCF7] p-4"><p className="text-[13px] font-semibold text-obc-charcoal">{slotStatusLabels[slot.status]}</p><p className="mt-1 text-[12px] text-obc-muted">{slot.status === "available" ? "Belum ada booking pada jam ini." : slot.status === "locked" ? "Slot sedang diproses oleh pelanggan lain." : "Tidak ada detail booking yang tersedia untuk slot ini."}</p></div> : <div className="mt-5 space-y-6">
						{details.map(({ booking, detail, error }) => <article key={booking.id} className="space-y-4 border-b border-obc-border pb-5 last:border-0 last:pb-0">
							<div className="flex flex-wrap items-start justify-between gap-3">
								<div className="flex min-w-0 items-start gap-2.5"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-obc-ivory text-obc-green"><UserRound size={17} /></span><div className="min-w-0"><h3 className="truncate text-[14px] font-semibold text-obc-charcoal">{detail?.customer?.name ?? detail?.guest?.name ?? detail?.staffCreator?.name ?? "Walk-in / tanpa akun"}</h3><p className="mt-0.5 text-[11px] text-obc-muted">ID booking · {booking.id}</p></div></div>
								<div className="flex flex-wrap items-center gap-2">
									<span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${bookingStatusClasses[detail?.status ?? booking.status]}`}>{bookingStatusLabels[detail?.status ?? booking.status]}</span>
								{detail && !isFullDayBooking(detail) && !["cancelled", "expired", "refunded"].includes(detail.status) && <button type="button" disabled={isMembershipInvoice(detail) && (membershipRescheduleStatus !== "available" || !isMembershipRescheduleWithinWindow(detail) || loadingMembershipPackage || !membershipPackageDetails)} onClick={() => setRescheduleTarget({ booking, detail })} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-obc-border px-2.5 text-[11px] font-semibold text-obc-charcoal transition-colors hover:bg-obc-ivory disabled:cursor-not-allowed disabled:opacity-50"><CalendarDays size={14} />{isMembershipInvoice(detail) && membershipRescheduleStatus === "used" ? "Jatah reschedule terpakai" : isMembershipInvoice(detail) && !isMembershipRescheduleWithinWindow(detail) ? "Lewat batas H-2" : isMembershipInvoice(detail) && loadingMembershipPackage ? "Memuat paket..." : isMembershipInvoice(detail) && membershipRescheduleStatus === "loading" ? "Memeriksa jatah..." : isMembershipInvoice(detail) && membershipRescheduleStatus === "error" ? "Jatah tidak dapat diperiksa" : "Jadwalkan ulang"}</button>}
								</div>
							</div>

							{error && <p role="alert" className="rounded-lg bg-[#FDF2F2] px-3 py-2 text-[12px] text-[#A53B3B]">{error}</p>}
							{detail && isMembershipInvoice(detail) && <p role="status" className={`rounded-lg border px-3 py-2.5 text-[11px] leading-5 ${membershipRescheduleStatus === "used" || !isMembershipRescheduleWithinWindow(detail) || membershipRescheduleStatus === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-[#CFE0C7] bg-[#F3F8E8] text-[#315D2C]"}`}>
								{getMembershipRescheduleMessage(membershipRescheduleStatus, isMembershipRescheduleWithinWindow(detail), loadingMembershipPackage)}
							</p>}
							{isMembershipInvoice(detail) && <div className="rounded-lg border border-obc-border bg-[#FDFCF7] px-3 py-2.5"><p className="text-[10px] font-semibold uppercase tracking-wide text-obc-green">Paket membership</p><p className="mt-1 text-[12px] font-semibold text-obc-charcoal">{membershipPackageDetails?.name ?? membershipPackageName ?? "Paket tidak ditemukan"}</p>{membershipPackageDetails && <p className="mt-1 text-[11px] text-obc-muted">{membershipPackageDetails.dayOption === "weekend" ? "Weekend" : membershipPackageDetails.dayOption === "weekday" ? "Weekday" : "Semua hari"}{membershipPackageDetails.startTime && membershipPackageDetails.endTime ? ` · ${membershipPackageDetails.startTime}–${membershipPackageDetails.endTime}` : ""}{membershipPackageDetails.totalSessions ? ` · ${membershipPackageDetails.totalSessions} sesi` : ""}</p>}{loadingMembershipPackage && <p role="status" className="mt-1 text-[11px] text-obc-muted">Memuat ketentuan paket...</p>}<p className="mt-2 text-[11px] leading-5 text-obc-muted">{membershipRescheduleStatus === "used" ? "Jatah reschedule membership sudah digunakan. Sesi lainnya tetap mengikuti jadwal awal." : membershipRescheduleStatus === "error" ? "Jatah reschedule gagal diperiksa. Coba muat ulang sebelum melanjutkan." : membershipRescheduleStatus === "loading" ? "Memeriksa jatah reschedule membership..." : !isMembershipRescheduleWithinWindow(detail) ? "Reschedule sesi membership hanya tersedia paling lambat H-2 sebelum jadwal." : "Paket membership mendapat satu kali reschedule untuk seluruh sesi. Sesi lain tidak ikut berubah."}</p></div>}
							<DetailDisclosure id={`customer-details-${booking.id}`} title="Data pelanggan" icon={UserRound} expanded={expandedDetails[`${booking.id}:customer`] ?? true} onToggle={() => toggleDetail(booking.id, "customer")}>
								<dl className="grid gap-x-4 gap-y-3 rounded-lg border border-obc-border bg-[#FDFCF7] p-3 text-[12px] sm:grid-cols-2">
									<div><dt className="text-[10px] text-obc-muted">Email</dt><dd className="mt-0.5 break-all font-medium text-obc-charcoal">{detail?.customer?.email ?? detail?.guest?.email ?? detail?.staffCreator?.email ?? "-"}</dd></div>
									<div><dt className="text-[10px] text-obc-muted">Telepon</dt><dd className="mt-0.5 font-medium text-obc-charcoal">{detail?.customer?.phone ?? detail?.guest?.phone ?? "-"}</dd></div>
									<div><dt className="text-[10px] text-obc-muted">Dibuat oleh</dt><dd className="mt-0.5 font-medium text-obc-charcoal">{detail?.staffCreator?.name ?? "Pelanggan"}</dd></div>
										<div><dt className="text-[10px] text-obc-muted">Jenis booking</dt><dd className="mt-0.5 capitalize font-medium text-obc-charcoal">{detail ? `${humanize(detail.sportType)} · ${detail.notes?.includes("Invoice membership") ? "Membership" : humanize(detail.bookingType)}` : "-"}</dd></div>
								</dl>
							</DetailDisclosure>

							{detail && <>
								<DetailDisclosure id={`booking-info-${booking.id}`} title="Informasi booking" icon={FileText} expanded={expandedDetails[`${booking.id}:booking`] ?? true} onToggle={() => toggleDetail(booking.id, "booking")}>
									<dl className="mt-2 grid gap-x-4 gap-y-3 rounded-lg border border-obc-border p-3 text-[12px] sm:grid-cols-2">
										<div><dt className="text-[10px] text-obc-muted">Lapangan</dt><dd className="mt-0.5 font-medium text-obc-charcoal">{detail.resource.name}</dd></div>
										<div><dt className="text-[10px] text-obc-muted">Lokasi</dt><dd className="mt-0.5 font-medium text-obc-charcoal">{detail.resource.location ? `${detail.resource.location.name}, ${detail.resource.location.city}` : "-"}</dd></div>
										<div><dt className="text-[10px] text-obc-muted">Durasi</dt><dd className="mt-0.5 font-medium text-obc-charcoal">{isFullDayBooking(detail) ? "Full booking" : `${detail.durationMinutes} menit`}</dd></div>
										{isFullDayBooking(detail) && <div><dt className="text-[10px] text-obc-muted">Waktu full booking</dt><dd className="mt-0.5 font-medium text-obc-charcoal">{detail.startTime}–{detail.endTime}</dd></div>}
										<div><dt className="text-[10px] text-obc-muted">Sumber</dt><dd className="mt-0.5 capitalize font-medium text-obc-charcoal">{humanize(detail.source)}</dd></div>
										{detail.membershipSession && <div><dt className="text-[10px] text-obc-muted">Sesi membership</dt><dd className="mt-0.5 font-medium text-obc-charcoal">Sesi {detail.membershipSession.sessionNumber} · {humanize(detail.membershipSession.status)}</dd></div>}
										{detail.activeLock && <div><dt className="text-[10px] text-obc-muted">Batas proses pembayaran</dt><dd className="mt-0.5 font-medium text-obc-charcoal">{formatDateTime(detail.activeLock.lockedUntil)}</dd></div>}
									</dl>
									<div className="mt-3 grid gap-3 rounded-lg bg-[#FDFCF7] p-3 text-[11px] text-obc-muted sm:grid-cols-2">
										<p>Dibuat: {formatDateTime(detail.createdAt)}</p><p>Diperbarui: {formatDateTime(detail.updatedAt)}</p>
										{detail.paidAt && <p>Dilunasi: {formatDateTime(detail.paidAt)}</p>}{detail.completedAt && <p>Selesai: {formatDateTime(detail.completedAt)}</p>}
										{detail.cancelledAt && <p>Dibatalkan: {formatDateTime(detail.cancelledAt)}</p>}{detail.cancellationReason && <p>Alasan pembatalan: {detail.cancellationReason}</p>}
									</div>
								</DetailDisclosure>

								{!isMembershipInvoice(detail) && <DetailDisclosure id={`booking-cost-${booking.id}`} title="Rincian biaya" icon={CreditCard} expanded={expandedDetails[`${booking.id}:cost`] ?? true} onToggle={() => toggleDetail(booking.id, "cost")}>
									<div className="mt-2 divide-y divide-obc-border rounded-lg border border-obc-border px-3 text-[12px]">
										<div className="flex justify-between gap-3 py-2.5"><span className="text-obc-muted">Harga booking</span><span className="font-medium text-obc-charcoal">{formatMoney(detail.basePrice)}</span></div>
										{detail.discountAmount > 0 && <div className="flex justify-between gap-3 py-2.5"><span className="text-obc-muted">Diskon</span><span className="font-medium text-obc-green">- {formatMoney(detail.discountAmount)}</span></div>}
										<div className="flex justify-between gap-3 py-2.5"><span className="text-obc-muted">Biaya admin</span><span className="font-medium text-obc-charcoal">{formatMoney(detail.adminFee)}</span></div>
										<div className="flex justify-between gap-3 py-2.5 font-semibold"><span className="text-obc-charcoal">Total</span><span className="text-obc-charcoal">{detail.totalPriceFormatted || formatMoney(detail.totalPrice)}</span></div>
										{detail.refundedAmount > 0 && <div className="flex justify-between gap-3 py-2.5"><span className="text-obc-muted">Dana dikembalikan</span><span className="font-medium text-[#A53B3B]">{detail.refundedAmountFormatted || formatMoney(detail.refundedAmount)}</span></div>}
									</div>
								</DetailDisclosure>}

								<DetailDisclosure id={`booking-payments-${booking.id}`} title="Riwayat pembayaran" icon={CreditCard} expanded={expandedDetails[`${booking.id}:payments`] ?? true} onToggle={() => toggleDetail(booking.id, "payments")}>
									{detail.payments.length ? <div className="mt-2 divide-y divide-obc-border rounded-lg border border-obc-border px-3">{detail.payments.map((payment) => <div key={payment.id} className="py-3 text-[12px]">
											<div className="flex flex-wrap justify-between gap-2"><span className="font-semibold text-obc-charcoal">{payment.totalAmountFormatted || formatMoney(payment.totalAmount)}</span><span className="rounded-full bg-obc-ivory px-2 py-0.5 text-[10px] font-medium capitalize text-obc-charcoal">{humanize(payment.status)}</span></div>
											<p className="mt-1 text-obc-muted">{humanize(payment.paymentType)}{payment.method ? ` · ${humanize(payment.method)}` : ""}</p>
											<p className="mt-1 text-[10px] text-obc-muted">Dibuat {formatDateTime(payment.createdAt)}{payment.paidAt ? ` · Dibayar ${formatDateTime(payment.paidAt)}` : ""}{payment.expiredAt ? ` · Kedaluwarsa ${formatDateTime(payment.expiredAt)}` : ""}</p>
											{payment.midtransOrderId && <p className="mt-1 break-all text-[10px] text-obc-muted">Order ID · {payment.midtransOrderId}</p>}
										</div>)}</div> : <p className="mt-2 rounded-lg border border-obc-border p-3 text-[12px] text-obc-muted">Belum ada catatan pembayaran.</p>}
								</DetailDisclosure>

								{detail.notes && <DetailDisclosure id={`booking-notes-${booking.id}`} title="Catatan" icon={FileText} expanded={expandedDetails[`${booking.id}:notes`] ?? true} onToggle={() => toggleDetail(booking.id, "notes")}>
									<p className="whitespace-pre-line rounded-lg border border-obc-border bg-[#FDFCF7] p-3 text-[12px] leading-5 text-obc-charcoal">{detail.notes}</p>
								</DetailDisclosure>}
							</>}
						</article>)}
					</div>}
				</div>
				<footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-obc-border bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
					<button type="button" onClick={onClose} className="h-10 rounded-lg border border-obc-border px-4 text-[12px] font-semibold text-obc-charcoal transition-colors hover:bg-obc-ivory">Tutup</button>
					{slot.status === "available" && bookings.length === 0 && (
						<button type="button" disabled={checkingAvailability} onClick={() => void createInvoiceForSlot()} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-obc-green px-4 text-[12px] font-semibold text-white transition-colors hover:bg-obc-green-hover disabled:cursor-wait disabled:opacity-60">
							<Receipt size={15} />{checkingAvailability ? "Memeriksa slot..." : "Buat invoice untuk slot ini"}
						</button>
					)}
				</footer>
			</section>
		</div>
		{rescheduleTarget && <BookingUpdateModal resource={resource} booking={rescheduleTarget.booking} detail={rescheduleTarget.detail} membershipPackage={membershipPackageDetails} slotStatusLabel={slotStatusLabels[slot.status]} bookingStatusLabel={bookingStatusLabels[rescheduleTarget.detail.status]} onClose={() => setRescheduleTarget(null)} onUpdated={() => { onBookingChanged(); onClose(); }} />}
		</>
	);
}