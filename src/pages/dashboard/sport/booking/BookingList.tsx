import { useState } from "react";
import { sportOptions } from "../../services/sport/courtService";
import type {
  BookingCalendarItem,
  ResourceAvailability,
  SportType,
} from "../../services/sport/SportService";
import type { CourtResource } from "../../services/sport/courtService";
import BookingDetailModal from "./BookingDetailModal";
import FullDayBookingModal from "./FullDayBookingModal";
import BookingResourceSchedule from "./BookingResourceSchedule";
import {
  formatBookingDate as formatDate,
  toLocalDateKey,
} from "../../../../utils/formatters";

type SelectedSlot = {
  resource: CourtResource;
  slot: ResourceAvailability["slots"][number];
  bookings: BookingCalendarItem[];
  sportType: SportType;
};

type Props = {
  resources: CourtResource[];
  availability: Record<string, ResourceAvailability>;
  bookings: BookingCalendarItem[];
  loading: boolean;
  selectedDate: string;
  onBookingCreated: () => void;
};

const toMinutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

const sportLabel = (value: string) =>
  sportOptions.find((option) => option.value === value)?.label ??
  value.replaceAll("_", " ");

export default function BookingList({
  resources,
  availability,
  bookings,
  loading,
  selectedDate,
  onBookingCreated,
}: Props) {
  const [selectedSport, setSelectedSport] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlot | null>(null);
  const [fullDayTarget, setFullDayTarget] = useState<{
    resource: CourtResource;
    startTime: string;
    endTime: string;
    sportType: SportType;
  } | null>(null);
  const sports = Array.from(
    new Set(resources.flatMap((resource) => resource.sportTypes)),
  ).map((value) => ({ value, label: sportLabel(value) }));
  const activeSport =
    sports.find((sport) => sport.value === selectedSport)?.value ??
    sports[0]?.value;
  const sportResources = resources.filter(
    (resource) => activeSport && resource.sportTypes.includes(activeSport),
  );
  const isPastDate = Boolean(
    selectedDate && selectedDate < toLocalDateKey(new Date()),
  );

  const openSlot = (
    resource: CourtResource,
    slot: ResourceAvailability["slots"][number],
  ) => {
    const slotStart = toMinutes(slot.startTime);
    const slotEnd = toMinutes(slot.endTime);
    const relatedBookings = bookings.filter((booking) => {
      if (
        booking.resource.id !== resource.id ||
        ["cancelled", "expired", "refunded"].includes(booking.status)
      )
        return false;
      return (
        toMinutes(booking.startTime) < slotEnd &&
        toMinutes(booking.endTime) > slotStart
      );
    });
    setSelectedSlot({
      resource,
      slot,
      bookings: relatedBookings,
      sportType: activeSport as SportType,
    });
  };

  return (
    <>
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-obc-green">
              Jadwal lapangan
            </p>
            <h2 className="mt-1 font-heading text-lg font-bold text-obc-charcoal">
              {selectedDate ? formatDate(selectedDate) : "Pilih tanggal"}
            </h2>
          </div>
          {selectedDate && (
            <p className="text-[12px] text-obc-muted">
              {bookings.length.toLocaleString("id-ID")} booking pada tanggal ini
            </p>
          )}
        </div>

        {sports.length > 0 && (
          <div
            role="tablist"
            aria-label="Kategori olahraga"
            className="flex gap-2 overflow-x-auto border-b border-obc-border pb-2"
          >
            {sports.map((sport) => (
              <button
                key={sport.value}
                type="button"
                role="tab"
                aria-selected={activeSport === sport.value}
                onClick={() => setSelectedSport(sport.value)}
                className={`shrink-0 rounded-lg border px-3 py-2 text-[12px] font-semibold transition-colors ${activeSport === sport.value ? "border-obc-green bg-[#E7F5D0] text-obc-green" : "border-obc-border bg-white text-obc-muted hover:border-obc-green hover:text-obc-charcoal"}`}
              >
                {sport.label}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div
            role="status"
            className="rounded-xl border border-obc-border bg-white px-4 py-12 text-center text-[13px] text-obc-muted"
          >
            Memuat jadwal lapangan...
          </div>
        ) : !selectedDate ? (
          <div className="rounded-xl border border-obc-border bg-white px-4 py-12 text-center text-[13px] text-obc-muted">
            Pilih tanggal untuk melihat jadwal lapangan.
          </div>
        ) : !sportResources.length ? (
          <div className="rounded-xl border border-obc-border bg-white px-4 py-12 text-center text-[13px] text-obc-muted">
            Belum ada lapang untuk kategori ini.
          </div>
        ) : (
          <div className="space-y-3">
            {sportResources.map((resource) => (
              <BookingResourceSchedule
                key={resource.id}
                resource={resource}
                schedule={availability[resource.id]}
                bookings={bookings}
                sportType={activeSport as SportType}
                isPastDate={isPastDate}
                onSelectSlot={openSlot}
                onViewFullDay={(selectedResource, slot, relatedBookings, sportType) => {
                  setSelectedSlot({ resource: selectedResource, slot, bookings: relatedBookings, sportType });
                }}
                onStartFullDay={(selectedResource, startTime, endTime, sportType) => {
                  setFullDayTarget({ resource: selectedResource, startTime, endTime, sportType });
                }}
              />
            ))}
          </div>
        )}
      </section>

      {selectedSlot && (
        <BookingDetailModal
          resource={selectedSlot.resource}
          slot={selectedSlot.slot}
          bookings={selectedSlot.bookings}
          date={selectedDate}
          sportType={selectedSlot.sportType}
          onClose={() => setSelectedSlot(null)}
          onBookingChanged={onBookingCreated}
        />
      )}
      {fullDayTarget && (
        <FullDayBookingModal
          resource={fullDayTarget.resource}
          date={selectedDate}
          startTime={fullDayTarget.startTime}
          endTime={fullDayTarget.endTime}
          sportType={fullDayTarget.sportType}
          onClose={() => setFullDayTarget(null)}
          onCreated={onBookingCreated}
        />
      )}
    </>
  );
}
