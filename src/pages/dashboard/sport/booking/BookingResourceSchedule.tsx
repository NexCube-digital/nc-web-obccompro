import { Clock3, Eye, MapPin } from "lucide-react";
import type { BookingCalendarItem, ResourceAvailability, SportType } from "../../services/sport/SportService";
import type { CourtResource } from "../../services/sport/courtService";

const slotStatusLabels: Record<ResourceAvailability["slots"][number]["status"], string> = {
  available: "Tersedia",
  booked: "Terisi",
  locked: "Sedang diproses",
  maintenance: "Perawatan",
  closed: "Tutup",
};

const toMinutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

interface BookingResourceScheduleProps {
  resource: CourtResource;
  schedule: ResourceAvailability | undefined;
  bookings: BookingCalendarItem[];
  sportType: SportType;
  isPastDate: boolean;
  onSelectSlot: (resource: CourtResource, slot: ResourceAvailability["slots"][number]) => void;
  onViewFullDay: (
    resource: CourtResource,
    slot: ResourceAvailability["slots"][number],
    bookings: BookingCalendarItem[],
    sportType: SportType,
  ) => void;
  onStartFullDay: (
    resource: CourtResource,
    startTime: string,
    endTime: string,
    sportType: SportType,
  ) => void;
}

export default function BookingResourceSchedule({
  resource,
  schedule,
  bookings,
  sportType,
  isPastDate,
  onSelectSlot,
  onViewFullDay,
  onStartFullDay,
}: BookingResourceScheduleProps) {
  const openingMinute = schedule?.operatingHours ? toMinutes(schedule.operatingHours.openTime) : 0;
  const closingMinute = schedule?.operatingHours ? toMinutes(schedule.operatingHours.closeTime) : 0;
  const interval = Math.max(resource.slotMinutes, 15);
  const slots = schedule?.slots.filter(
    (slot) => (toMinutes(slot.startTime) - openingMinute) % interval === 0,
  ) ?? [];
  const activeResourceBookings = bookings.filter(
    (booking) => booking.resource.id === resource.id
      && !["cancelled", "expired", "refunded"].includes(booking.status),
  );
  const dayDuration = closingMinute - openingMinute;
  const fullDayBookings = dayDuration > 0
    ? activeResourceBookings.filter((booking) => {
        const start = toMinutes(booking.startTime);
        const end = toMinutes(booking.endTime);
        return (start <= openingMinute && end >= closingMinute)
          || end - start >= dayDuration
          || end - start >= 720;
      })
    : [];
  const fullDaySlot = schedule?.slots.find((slot) => slot.status === "booked") ?? schedule?.slots[0];
  const hasActiveBooking = activeResourceBookings.length > 0;
  const hasUnavailableSlot = schedule?.slots.some((slot) => slot.status !== "available") ?? false;
  const fullDayUnavailable = hasActiveBooking || hasUnavailableSlot;

  return (
    <article className="overflow-hidden rounded-xl border border-obc-border bg-white">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-obc-border px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h3 className="truncate text-[14px] font-semibold text-obc-charcoal">{resource.name}</h3>
          {resource.location && (
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-obc-muted">
              <MapPin size={12} />{resource.location.name}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {schedule?.operatingHours && (
            <p className="whitespace-nowrap text-[11px] text-obc-muted">
              Jam operasional {schedule.operatingHours.openTime}–{schedule.operatingHours.closeTime}
            </p>
          )}
          {fullDayBookings.length > 0 && fullDaySlot && (
            <button
              type="button"
              onClick={() => onViewFullDay(resource, fullDaySlot, fullDayBookings, sportType)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-obc-border px-3 text-[11px] font-semibold text-obc-charcoal transition-colors hover:border-obc-green hover:bg-[#F3F8E8]"
            >
              <Eye size={14} />Detail full booking
            </button>
          )}
          {!isPastDate && (
            <button
              type="button"
              title={fullDayUnavailable ? "Sudah ada jadwal terisi pada tanggal ini" : undefined}
              disabled={!schedule?.operatingHours || schedule.isClosed || fullDayUnavailable}
              onClick={() => {
                if (schedule?.operatingHours) {
                  onStartFullDay(resource, schedule.operatingHours.openTime, schedule.operatingHours.closeTime, sportType);
                }
              }}
              className="h-8 rounded-lg border border-obc-green px-3 text-[11px] font-semibold text-obc-green transition-colors hover:bg-[#E7F5D0] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Full booking
            </button>
          )}
        </div>
      </header>
      <div className="p-4 sm:px-5">
        {!schedule ? (
          <p className="text-[12px] text-obc-muted">Jadwal lapangan tidak tersedia.</p>
        ) : schedule.isClosed || slots.length === 0 ? (
          <p className="text-[12px] text-obc-muted">Tidak ada jadwal pada tanggal ini.</p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6">
            {slots.map((slot) => (
              <button
                key={slot.startTime}
                type="button"
                onClick={() => onSelectSlot(resource, slot)}
                title={`${slotStatusLabels[slot.status]} · ${slot.startTime}–${slot.endTime}`}
                className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border text-[12px] font-semibold transition-colors ${slot.status === "available" ? "border-obc-border bg-[#F3F8E8] text-obc-green hover:border-obc-green hover:bg-obc-green hover:text-white" : slot.status === "booked" ? "border-[#EBCBC7] bg-[#FDF2F2] text-[#A53B3B] hover:border-[#B42318]" : "border-obc-border bg-[#F1EFE8] text-obc-muted hover:border-obc-green"}`}
              >
                <Clock3 size={13} />{slot.startTime}
              </button>
            ))}
          </div>
        )}
        {schedule && (
          <div className="mt-3 flex flex-wrap gap-3 border-t border-obc-border pt-3 text-[10px] text-obc-muted">
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-[#F3F8E8] ring-1 ring-obc-border" />Tersedia</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-[#FDF2F2] ring-1 ring-[#EBCBC7]" />Terisi</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-[#F1EFE8] ring-1 ring-obc-border" />Diproses / tutup</span>
          </div>
        )}
      </div>
    </article>
  );
}
