import { Check } from "lucide-react";
import type { CourtResource } from "../../../services/sport/courtService";
import type { AvailabilitySlot } from "../../../services/admin/invoiceService";
import type { MembershipPackage } from "../../../services/sport/SportService";
import BookingCalendar from "../../../sport/booking/BookingCalendar";
import MembershipScheduleSection from "./MembershipScheduleSection";

type MembershipSession = { bookingDate: string; startTime: string; endTime: string };

interface MembershipFormProps {
  region: "main" | "aside";
  step: number;
  membershipPackage: MembershipPackage;
  sessions: MembershipSession[];
  compatibleFacilities: CourtResource[];
  packageSports: string[];
  resourceId: string;
  selectedSportType: string;
  selectedFacility: CourtResource | null;
  activeSession: number;
  availabilityByDate: ReadonlyMap<string, AvailabilitySlot[]>;
  availabilityLoading: boolean;
  availabilityError: boolean;
  calendarMonth: Date;
  today: Date;
  bookedDates: Date[];
  unavailableDates: Date[];
  loadingCalendarDates: boolean;
  serviceFee: number;
  serviceFeeReady: boolean;
  amount: number;
  onChooseFacility: (id: string, sportType?: string) => void;
  onChooseSportType: (sportType: string) => void;
  onSessionsChange: (sessions: MembershipSession[]) => void;
  onResetSchedule: () => void;
  onDateChange: (date: string) => void;
  onCalendarMonthChange: (month: Date) => void;
  formatAmount: (amount: number) => string;
}

export default function MembershipForm({
  region,
  step,
  membershipPackage,
  sessions,
  compatibleFacilities,
  packageSports,
  resourceId,
  selectedSportType,
  selectedFacility,
  activeSession,
  availabilityByDate,
  availabilityLoading,
  availabilityError,
  calendarMonth,
  today,
  bookedDates,
  unavailableDates,
  loadingCalendarDates,
  serviceFee,
  serviceFeeReady,
  amount,
  onChooseFacility,
  onChooseSportType,
  onSessionsChange,
  onResetSchedule,
  onDateChange,
  onCalendarMonthChange,
  formatAmount,
}: MembershipFormProps) {
  const needsScope = !membershipPackage.sportType
    || (!membershipPackage.resourceId && !membershipPackage.resource);
  const needsFacility = !membershipPackage.resourceId && !membershipPackage.resource;
  const disabledWeekdays = membershipPackage.dayOption === "weekend"
    ? [1, 2, 3, 4, 5]
    : membershipPackage.dayOption === "weekday"
      ? [0, 6]
      : [];

  return (
    <>
      {region === "main" && step === 2 && (
        <div className="space-y-4">
          {needsScope && (
            <section className="rounded-xl border border-obc-border bg-white p-4 sm:p-5">
              <h3 className="font-heading text-[15px] font-bold text-obc-charcoal">Pilih cakupan pesanan</h3>
              <p className="mt-1 text-[11px] text-obc-muted">Paket cakupan semua membutuhkan pilihan olahraga dan/atau lapangan untuk jadwal booking.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-1">
                {needsFacility && (
                  <fieldset className="text-[11px] font-semibold text-obc-charcoal">
                    <legend>Lapangan</legend>
                    <div
                      role="group"
                      aria-label="Pilihan lapangan"
                      className={`mt-2 grid max-h-52 gap-2 overflow-y-auto pr-1 ${compatibleFacilities.length === 1 ? "grid-cols-1" : "sm:grid-cols-2 lg:grid-cols-3"}`}
                    >
                      {compatibleFacilities.map((facility) => {
                        const selected = resourceId === facility.id;
                        return (
                          <button
                            key={facility.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => onChooseFacility(facility.id, membershipPackage.sportType ?? packageSports[0])}
                            className={`flex min-h-12 min-w-0 items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${selected ? "border-obc-green bg-[#F3F8E8]" : "border-obc-border bg-white hover:border-obc-green hover:bg-[#FDFCF7]"}`}
                          >
                            <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-obc-charcoal">{facility.name}</span>
                            {selected && <Check size={16} className="shrink-0 text-obc-green" />}
                          </button>
                        );
                      })}
                    </div>
                    {!compatibleFacilities.length && (
                      <p className="mt-2 rounded-lg border border-dashed border-obc-border px-3 py-5 text-center text-[11px] font-normal text-obc-muted">
                        Tidak ada lapangan yang mendukung olahraga paket ini.
                      </p>
                    )}
                  </fieldset>
                )}
                {!membershipPackage.sportType && (
                  <label className="text-[11px] font-semibold text-obc-charcoal">
                    Jenis olahraga
                    <select
                      value={selectedSportType}
                      onChange={(event) => onChooseSportType(event.target.value)}
                      disabled={!resourceId}
                      className="mt-1 h-11 w-full rounded-lg border border-obc-border bg-[#FDFCF7] px-3 text-[13px] font-normal disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <option value="">Pilih jenis olahraga</option>
                      {Array.from(new Set((selectedFacility?.sportTypes ?? []).filter(Boolean))).map((sport) => (
                        <option key={sport} value={sport}>{sport.replaceAll("_", " ")}</option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            </section>
          )}
          <MembershipScheduleSection
            key={`membership-session-${activeSession}`}
            membershipPackage={membershipPackage}
            sportType={membershipPackage.sportType ?? selectedSportType}
            sessions={sessions}
            activeSessionIndex={activeSession}
            availabilityByDate={availabilityByDate}
            availabilityLoading={availabilityLoading}
            availabilityError={availabilityError}
            onResetSchedule={onResetSchedule}
            onSessionsChange={onSessionsChange}
          />
        </div>
      )}
      {region === "main" && step === 3 && (
        <section className="rounded-xl border border-obc-border bg-white p-4 shadow-[0_1px_2px_rgba(52,49,51,0.04)] sm:p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-obc-green">Ringkasan harga membership</p>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-obc-charcoal">{membershipPackage.name}</p>
              <p className="mt-1 text-[11px] text-obc-muted">{membershipPackage.totalSessions} sesi membership</p>
            </div>
            <p className="shrink-0 text-[14px] font-semibold text-obc-charcoal">{formatAmount(membershipPackage.memberPrice)}</p>
          </div>
          {serviceFeeReady && (
            <div className="mt-3 flex items-center justify-between border-t border-obc-border pt-3 text-[12px]">
              <span className="text-obc-muted">Biaya layanan</span>
              <span className="font-semibold text-obc-charcoal">{formatAmount(serviceFee)}</span>
            </div>
          )}
          <div className={`${serviceFeeReady ? "mt-0" : "mt-3 border-t border-obc-border pt-3"} flex items-center justify-between`}>
            <span className="text-[12px] font-medium text-obc-muted">Total yang harus dibayar</span>
            <span className="font-heading text-[20px] font-bold text-obc-green">{formatAmount(amount)}</span>
          </div>
        </section>
      )}
      {region === "aside" && step === 1 && (
        <aside className="h-fit rounded-xl border border-obc-border bg-white p-5 shadow-[0_2px_12px_rgba(31,51,32,0.04)] lg:sticky lg:top-5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-obc-green">Paket membership dipilih</p>
          <h3 className="mt-1 font-heading text-[18px] font-bold text-obc-charcoal">{membershipPackage.name}</h3>
          {membershipPackage.description && <p className="mt-2 text-[11px] leading-5 text-obc-muted">{membershipPackage.description}</p>}
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-obc-border pt-4 text-[12px]">
            <div><dt className="text-obc-muted">Olahraga</dt><dd className="mt-1 font-semibold capitalize text-obc-charcoal">{membershipPackage.sportType}</dd></div>
            <div><dt className="text-obc-muted">Hari</dt><dd className="mt-1 font-semibold text-obc-charcoal">{membershipPackage.dayOption === "weekend" ? "Weekend" : membershipPackage.dayOption === "weekday" ? "Weekday" : "Tidak dipilih"}</dd></div>
            <div className="min-w-0"><dt className="text-obc-muted">Peralatan</dt><dd className="mt-1 whitespace-nowrap font-semibold text-obc-charcoal">{membershipPackage.equipmentOption === "with_equipment" ? "Dengan alat" : membershipPackage.equipmentOption === "without_equipment" ? "Tanpa alat" : membershipPackage.equipmentOption === "bundling_mizone" ? "Bundling Mizone" : "Tidak dipilih"}</dd></div>
            <div className="min-w-0"><dt className="text-obc-muted">Jam bermain</dt><dd className="mt-1 whitespace-nowrap font-semibold tabular-nums text-obc-charcoal">{membershipPackage.startTime && membershipPackage.endTime ? `${membershipPackage.startTime} – ${membershipPackage.endTime}` : "Tidak ditentukan"}</dd></div>
            <div><dt className="text-obc-muted">Sesi</dt><dd className="mt-1 font-semibold text-obc-charcoal">{membershipPackage.totalSessions} sesi</dd></div>
            <div><dt className="text-obc-muted">Masa berlaku</dt><dd className="mt-1 font-semibold text-obc-charcoal">{membershipPackage.validityDays} hari</dd></div>
            <div className="col-span-2 flex items-center justify-between border-t border-obc-border pt-3"><dt className="text-obc-muted">Harga member</dt><dd className="font-heading text-[16px] font-bold text-obc-green">{formatAmount(membershipPackage.memberPrice)}</dd></div>
          </dl>
        </aside>
      )}
      {region === "aside" && step === 2 && (
        <aside key={`membership-calendar-${activeSession}`} className="h-fit lg:sticky lg:top-5">
          <section className="overflow-hidden rounded-xl border border-obc-border bg-white">
            <div className="border-b border-obc-border bg-[#FDFCF7] px-4 py-3">
              <p className="text-[11px] font-semibold text-obc-charcoal">Kalender jadwal membership</p>
              <p className="mt-0.5 text-[10px] text-obc-muted">Pilih satu tanggal awal. Jadwal berulang setiap minggu.</p>
            </div>
            <BookingCalendar
              selectedDate={sessions[activeSession]?.bookingDate ?? ""}
              onDateChange={onDateChange}
              visibleMonth={calendarMonth}
              onVisibleMonthChange={onCalendarMonthChange}
              minDate={today}
              disabledWeekdays={disabledWeekdays}
              bookedDates={bookedDates}
              disabledDates={unavailableDates}
              loadingDates={loadingCalendarDates}
              showAvailabilityLegend={false}
              showClearAction={false}
            />
          </section>
        </aside>
      )}
    </>
  );
}