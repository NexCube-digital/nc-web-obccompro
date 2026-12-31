import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Clock3, MapPin, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import FormGuidelines from "../../../../components/ui/FormGuidelines";
import ThemedSelect from "../../components/common/ThemedSelect";
import { sportService, type BookingCalendarItem, type MembershipPackage, type ResourceAvailability, type SportBookingDetails } from "../../services/sport/SportService";
import type { CourtResource } from "../../services/sport/courtService";
import { formatBookingDate, toLocalDateKey } from "../../../../utils/formatters";
import BookingCalendar from "./BookingCalendar";

type Props = {
	resource: CourtResource;
	booking: BookingCalendarItem;
	detail: SportBookingDetails;
	membershipPackage?: Pick<MembershipPackage, "dayOption" | "startTime" | "endTime"> | null;
	slotStatusLabel: string;
	bookingStatusLabel: string;
	onClose: () => void;
	onUpdated: () => void;
};

const toMinutes = (value: string) => {
	const [hour, minute] = value.split(":").map(Number);
	return hour * 60 + minute;
};

const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

function getStartTimeOptions(
	availability: ResourceAvailability,
	durationMinutes: number,
	selectedDate: string,
	detail: SportBookingDetails,
	membershipPackage?: Pick<MembershipPackage, "startTime" | "endTime"> | null,
) {
	const interval = Math.max(availability.startIntervalMinutes, 1);
	const slotsByStart = new Map(availability.slots.map((item) => [toMinutes(item.startTime), item]));
	const existingStart = toMinutes(detail.startTime);
	const existingEnd = toMinutes(detail.endTime);
	const packageStart = membershipPackage?.startTime ? toMinutes(membershipPackage.startTime) : null;
	const packageEnd = membershipPackage?.endTime ? membershipPackage.endTime === "24:00" ? 24 * 60 : toMinutes(membershipPackage.endTime) : null;
	return availability.slots
		.map((item) => {
			const start = toMinutes(item.startTime);
			const end = start + durationMinutes;
			let available = end <= 24 * 60
				&& (packageStart === null || start >= packageStart)
				&& (packageEnd === null || end <= packageEnd);
			for (let minute = start; minute < end; minute += interval) {
				const overlapsExistingBooking = selectedDate === detail.bookingDate
					&& minute < existingEnd
					&& minute + interval > existingStart;
				if (overlapsExistingBooking || slotsByStart.get(minute)?.status !== "available") {
					available = false;
					break;
				}
			}
			return { time: item.startTime, available };
		})
		.filter(({ time }) => {
			const start = toMinutes(time);
			const end = start + durationMinutes;
			return end <= 24 * 60
				&& (packageStart === null || start >= packageStart)
				&& (packageEnd === null || end <= packageEnd);
		});
}

function isPastStartTime(time: string, selectedDate: string, now: Date) {
	return selectedDate === toLocalDateKey(now) && toMinutes(time) <= now.getHours() * 60 + now.getMinutes();
}

export default function BookingUpdateModal({ resource, booking, detail, membershipPackage, slotStatusLabel, bookingStatusLabel, onClose, onUpdated }: Props) {
	const queryClient = useQueryClient();
	const [selectedDate, setSelectedDate] = useState(() => {
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		const originalDate = new Date(`${detail.bookingDate}T00:00:00`);
		return toLocalDateKey(originalDate < today ? today : originalDate);
	});
	const [visibleMonth, setVisibleMonth] = useState(() => {
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		const originalDate = new Date(`${detail.bookingDate}T00:00:00`);
		return originalDate < today ? today : originalDate;
	});
	const [startTime, setStartTime] = useState(detail.startTime);
	const [durationMinutes, setDurationMinutes] = useState(detail.durationMinutes);
	const [reason, setReason] = useState("");
	const [error, setError] = useState("");
	const [availabilityError, setAvailabilityError] = useState("");
	const [availability, setAvailability] = useState<ResourceAvailability | null>(null);
	const [loadingAvailability, setLoadingAvailability] = useState(true);
	const [saving, setSaving] = useState(false);
	const [now, setNow] = useState(() => new Date());
	const isMembershipInvoice = detail.notes?.includes("Invoice membership") ?? false;
	const minimumDurationMinutes = String(detail.sportType) === "sepakbola" ? 120 : 60;
	const durationCandidates = isMembershipInvoice
		? [detail.durationMinutes]
		: Array.from({ length: Math.floor((480 - minimumDurationMinutes) / 60) + 1 }, (_, index) => minimumDurationMinutes + index * 60);
	const availableDurationOptions = availability
		? durationCandidates
			.filter((duration) => getStartTimeOptions(availability, duration, selectedDate, detail, isMembershipInvoice ? membershipPackage : null)
				.some(({ time, available }) => available && !isPastStartTime(time, selectedDate, now)))
		: [];
	const timeOptions = availability
		? getStartTimeOptions(availability, durationMinutes, selectedDate, detail, isMembershipInvoice ? membershipPackage : null)
		: [];
	const selectableTimes = timeOptions.filter(({ time, available }) => available && !isPastStartTime(time, selectedDate, now)).map(({ time }) => time);
	const selectedStartTime = selectableTimes.includes(startTime) ? startTime : selectableTimes[0] ?? "";
	const membershipDisabledWeekdays = membershipPackage?.dayOption === "weekend"
		? [1, 2, 3, 4, 5]
		: membershipPackage?.dayOption === "weekday"
			? [0, 6]
			: [];
	useEffect(() => {
		if (availableDurationOptions.length && !availableDurationOptions.includes(durationMinutes)) {
			setDurationMinutes(availableDurationOptions[0]!);
		}
	}, [availableDurationOptions, durationMinutes]);

	useEffect(() => {
		const timer = window.setInterval(() => setNow(new Date()), 30_000);
		return () => window.clearInterval(timer);
	}, []);

	useEffect(() => {
		let active = true;
		sportService.getResourceAvailability(resource.id, selectedDate, false)
			.then((result) => {
				if (!active) return;
				setAvailability(result);
			})
			.catch((loadError: unknown) => {
				if (active) setAvailabilityError(loadError instanceof Error ? loadError.message : "Jadwal pada tanggal tersebut gagal dimuat.");
			})
			.finally(() => {
				if (active) setLoadingAvailability(false);
			});
		return () => { active = false; };
	}, [detail, resource.id, selectedDate]);

	const changeDate = (value: string) => {
		const dayOfWeek = new Date(`${value}T00:00:00`).getDay();
		const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
		if (membershipPackage?.dayOption === "weekday" && isWeekend) {
			setError("Paket membership ini hanya dapat dijadwalkan pada weekday.");
			return;
		}
		if (membershipPackage?.dayOption === "weekend" && !isWeekend) {
			setError("Paket membership ini hanya dapat dijadwalkan pada weekend.");
			return;
		}
		setError("");
		setSelectedDate(value);
		setStartTime("");
		setAvailability(null);
		setLoadingAvailability(true);
		setAvailabilityError("");
	};

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError("");
		const currentTime = new Date();
		const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
		if (!selectedStartTime || (selectedDate === toLocalDateKey(currentTime) && toMinutes(selectedStartTime) <= currentMinutes)) {
			setNow(currentTime);
			setError("Pilih jam yang akan datang dan masih tersedia.");
			return;
		}
		setSaving(true);
		try {
			const result = await sportService.rescheduleBooking(booking.id, {
				bookingDate: selectedDate,
				startTime: selectedStartTime,
				endTime: toTime(toMinutes(selectedStartTime) + durationMinutes),
				reason: reason.trim() || undefined,
			});
			onClose();
			toast.success(result.invoiceNumber ? `${result.message} No. invoice: ${result.invoiceNumber}` : result.message);
			onUpdated();
			void queryClient.invalidateQueries({ queryKey: ["admin-invoices"] });
		} catch (submitError) {
			setError(submitError instanceof Error ? submitError.message : "Jadwal booking gagal diperbarui.");
		} finally {
			setSaving(false);
		}
	};

	const customerName = detail.customer?.name ?? detail.guest?.name ?? detail.staffCreator?.name ?? "Walk-in / tanpa akun";
	const location = resource.location
		? `${resource.location.name} (${resource.location.address || resource.location.city})`
		: detail.resource.location?.name ?? "Lokasi belum diatur";

	return (
		<div className="fixed inset-0 z-60 flex justify-center overflow-y-auto bg-transparent p-3 sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
			<section role="dialog" aria-modal="true" aria-labelledby="booking-update-title" className="my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-obc-border bg-white shadow-2xl sm:max-h-[calc(100dvh-2.5rem)]">
				<header className="flex shrink-0 items-start justify-between gap-4 border-b border-obc-border px-5 py-4 sm:px-6">
					<div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-obc-green">Detail booking</p><h2 id="booking-update-title" className="mt-1 truncate font-heading text-lg font-bold text-obc-charcoal sm:text-xl">{resource.name}</h2><p className="mt-1 flex items-center gap-1.5 text-[12px] text-obc-muted"><MapPin size={13} />{location}</p></div>
					<button type="button" aria-label="Tutup jadwalkan ulang" onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-lg text-obc-muted transition-colors hover:bg-obc-ivory hover:text-obc-charcoal"><X size={18} /></button>
				</header>

				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
					<div className="grid gap-3 rounded-lg bg-[#F3F8E8] p-4 sm:grid-cols-2 lg:grid-cols-4">
						<div className="flex items-start gap-2"><CalendarDays size={15} className="mt-0.5 shrink-0 text-obc-green" /><div><p className="text-[10px] text-obc-muted">Tanggal</p><p className="mt-0.5 text-[12px] font-semibold text-obc-charcoal">{formatBookingDate(detail.bookingDate)}</p></div></div>
						<div className="flex items-start gap-2"><Clock3 size={15} className="mt-0.5 shrink-0 text-obc-green" /><div><p className="text-[10px] text-obc-muted">Waktu</p><p className="mt-0.5 text-[12px] font-semibold text-obc-charcoal">{detail.startTime}–{detail.endTime}</p></div></div>
						<div><p className="text-[10px] text-obc-muted">Status slot</p><p className="mt-0.5 text-[12px] font-semibold text-obc-charcoal">{slotStatusLabel}</p></div>
						<div><p className="text-[10px] text-obc-muted">Status booking</p><p className="mt-0.5 text-[12px] font-semibold text-obc-charcoal">{bookingStatusLabel}</p></div>
					</div>
					<div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-obc-border px-3 py-2.5">
						<div className="flex items-center gap-2 text-[12px] font-semibold text-obc-charcoal"><UserRound size={15} className="text-obc-green" />{customerName}</div>
						<p className="break-all text-[11px] text-obc-muted">ID booking · {booking.id}</p>
					</div>

					<form onSubmit={(event) => { void submit(event); }} className="mt-5 space-y-4 border-t border-obc-border pt-4">
						<div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><CalendarDays size={16} className="text-obc-green" /><h3 className="text-[13px] font-semibold text-obc-charcoal">Jadwalkan ulang</h3></div><FormGuidelines sections={[{ title: "Jadwal booking", items: ["Pilih tanggal yang masih dapat dipesan dan pastikan tersedia untuk lapangan ini.", "Pilih durasi yang sesuai, lalu pilih jam mulai yang tersedia; slot merah atau nonaktif tidak dapat dipakai.", "Perubahan jadwal akan memperbarui booking yang dipilih. Pastikan pelanggan menyetujui waktu baru.", "Alasan perubahan opsional, maksimal 500 karakter, dan sebaiknya menjelaskan konteks perubahan."] }]} /></div>
						{isMembershipInvoice && <div role="note" className="grid gap-2 rounded-lg border border-[#CFE0C7] bg-[#F3F8E8] px-3 py-2.5 text-[11px] leading-5 text-[#315D2C] sm:grid-cols-2"><p><span className="font-semibold">Batas waktu:</span> jadwal awal harus masih berjarak minimal 48 jam (H-2).</p><p><span className="font-semibold">Jatah paket:</span> hanya satu sesi dari seluruh invoice membership dapat dijadwalkan ulang. Sesi lain tetap pada jadwal awal.</p></div>}
						<div className="grid items-start gap-4 lg:grid-cols-[minmax(260px,0.85fr)_minmax(0,1.15fr)]">
							<div><BookingCalendar selectedDate={selectedDate} onDateChange={changeDate} visibleMonth={visibleMonth} onVisibleMonthChange={setVisibleMonth} minDate={new Date(new Date().setHours(0, 0, 0, 0))} disabledWeekdays={membershipDisabledWeekdays} showClearAction={false} compact emptyDateLabel="Pilih tanggal baru" /></div>
							<div className="min-w-0 overflow-hidden rounded-xl border border-obc-border bg-white">
												<div className="flex flex-wrap items-center justify-between gap-3 border-b border-obc-border bg-[#FDFCF7] px-3 py-2.5">
													<div className="flex min-w-0 items-center gap-2"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green"><Clock3 size={15} /></span><div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wide text-obc-muted">Pilih jam mulai</p><p className="text-[10px] text-obc-muted">Durasi {durationMinutes / 60} jam</p></div></div>
													<label className="flex items-center gap-2 text-[11px] font-medium text-obc-charcoal">
														Durasi
														<ThemedSelect
															label="Durasi booking baru"
															value={String(durationMinutes)}
															options={availableDurationOptions.map((minutes) => ({ value: String(minutes), label: `${minutes / 60} jam` }))}
															disabled={loadingAvailability || !availableDurationOptions.length}
															onValueChange={(value) => { setDurationMinutes(Number(value)); setStartTime(""); }}
															className="h-9 min-w-24 text-[11px]"
														/>
													</label>
									{selectedStartTime && <span className="shrink-0 rounded-md bg-obc-green px-2.5 py-1 text-[12px] font-bold text-white">{selectedStartTime}</span>}
								</div>
								<div className="p-3">
									{loadingAvailability ? <p role="status" className="rounded-lg bg-[#FDFCF7] px-3 py-8 text-center text-[12px] text-obc-muted">Memeriksa slot tersedia...</p> : availabilityError ? <p role="alert" className="rounded-lg bg-[#FDF2F2] px-3 py-3 text-[12px] text-[#A53B3B]">{availabilityError}</p> : !timeOptions.length ? <p className="rounded-lg bg-[#FDFCF7] px-3 py-8 text-center text-[12px] text-obc-muted">Tidak ada jam mulai untuk durasi ini dalam rentang paket.</p> : <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">{timeOptions.map(({ time, available }) => { const isPast = isPastStartTime(time, selectedDate, now); const unavailable = !available || isPast; const isSelected = selectedStartTime === time; return <button key={time} type="button" disabled={unavailable} aria-pressed={isSelected} aria-label={unavailable ? `${time}, ${isPast ? "sudah lewat" : "sudah terisi"}` : time} onClick={() => setStartTime(time)} className={`h-9 rounded-lg border text-[11px] font-semibold transition-colors ${unavailable ? "cursor-not-allowed border-red-300 bg-red-50 text-red-600" : isSelected ? "border-obc-green bg-obc-green text-white shadow-sm" : "border-obc-border bg-white text-obc-charcoal hover:border-obc-green hover:bg-[#F3F8E8]"}`}>{time}</button>; })}</div>}
								</div>
							</div>
						</div>
						<label className="block text-[11px] font-medium text-obc-charcoal">Alasan (opsional)<input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} className="mt-1 h-9 w-full rounded-md border border-obc-border bg-white px-2 text-[12px] outline-none focus:border-obc-green" /></label>
						{error && <p role="alert" className="rounded-md bg-[#FDF2F2] px-3 py-2 text-[11px] text-[#A53B3B]">{error}</p>}
						<div className="flex justify-end gap-2 border-t border-obc-border pt-4">
							<button type="button" disabled={saving} onClick={onClose} className="h-9 rounded-lg border border-obc-border px-3 text-[11px] font-semibold text-obc-muted disabled:opacity-50">Batal</button>
							<button type="submit" disabled={saving || loadingAvailability || !selectedStartTime} className="h-9 rounded-lg bg-obc-green px-3 text-[11px] font-semibold text-white hover:bg-obc-green-hover disabled:cursor-wait disabled:opacity-50">{saving ? "Menyimpan..." : "Simpan jadwal"}</button>
						</div>
					</form>
				</div>
			</section>
		</div>
	);
}
