import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import type { MembershipPackage } from "../../../services/sport/SportService";
import type { AvailabilitySlot } from "../../../services/admin/invoiceService";
import { formatBookingDate } from "../../../../../utils/formatters";

export type MembershipSessionDraft = {
  bookingDate: string;
  startTime: string;
  endTime: string;
};

type Props = {
  membershipPackage: MembershipPackage;
  sportType: string;
  sessions: MembershipSessionDraft[];
  activeSessionIndex: number;
  availabilityByDate: ReadonlyMap<string, AvailabilitySlot[]>;
  availabilityLoading: boolean;
  availabilityError: boolean;
  onResetSchedule: () => void;
  onSessionsChange: (sessions: MembershipSessionDraft[]) => void;
};

const timeToMinutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

const minutesToTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export function isMembershipTimeRangeAvailable(
  startTime: string,
  duration: number,
  slots: readonly AvailabilitySlot[] | undefined,
) {
  if (!slots) return false;
  const end = timeToMinutes(startTime) + duration;
  let cursor = timeToMinutes(startTime);
  while (cursor < end) {
    const slot = slots.find((item) => timeToMinutes(item.startTime) === cursor);
    if (!slot?.available) return false;
    const slotEnd = timeToMinutes(slot.endTime);
    if (slotEnd <= cursor) return false;
    cursor = Math.min(end, slotEnd);
  }
  return true;
}

export default function MembershipScheduleSection({
  membershipPackage,
  sportType,
  sessions,
  activeSessionIndex,
  availabilityByDate,
  availabilityLoading,
  availabilityError,
  onResetSchedule,
  onSessionsChange,
}: Props) {
  const activeSession = sessions[activeSessionIndex] ?? { bookingDate: "", startTime: "", endTime: "" };
  const startMinute = membershipPackage.startTime ? timeToMinutes(membershipPackage.startTime) : 7 * 60;
  const endMinute = membershipPackage.endTime
    ? membershipPackage.endTime === "24:00" ? 24 * 60 : timeToMinutes(membershipPackage.endTime)
    : 24 * 60;
  const duration = sportType === "sepakbola" ? 120 : 60;
  const timeOptions: string[] = [];
  for (let minute = startMinute; minute + duration <= endMinute; minute += 60) timeOptions.push(minutesToTime(minute));

  const updateAllSessions = (patch: Partial<MembershipSessionDraft>) => {
    onSessionsChange(sessions.map((session) => ({ ...session, ...patch })));
  };

  const unavailable = (time: string) => {
    const start = timeToMinutes(time);
    const end = start + duration;
    if (availabilityLoading || availabilityError) return true;
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (activeSession.bookingDate === todayKey && start <= now.getHours() * 60 + now.getMinutes()) return true;
    const conflictsWithSession = sessions.some((session, index) => {
      if (index === activeSessionIndex || session.bookingDate !== activeSession.bookingDate || !session.startTime || !session.endTime) return false;
      return start < timeToMinutes(session.endTime) && end > timeToMinutes(session.startTime);
    });
    if (conflictsWithSession) return true;

    return sessions.some((session) => {
      if (!session.bookingDate) return true;
      return !isMembershipTimeRangeAvailable(
        time,
        duration,
        availabilityByDate.get(session.bookingDate),
      );
    });
  };

  const chooseTime = (time: string) => {
    if (unavailable(time)) {
      toast.error("Waktu ini tidak tersedia atau bentrok dengan sesi lain.");
      return;
    }
    const end = timeToMinutes(time) + duration;
    updateAllSessions({ startTime: time, endTime: minutesToTime(end) });
  };

  return (
    <section className="rounded-xl border border-obc-border bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-heading text-[15px] font-bold text-obc-charcoal">Pilih jadwal membership</h3>
          <p className="mt-1 text-[11px] leading-5 text-obc-muted">Pilih satu tanggal dan jam. Jadwal akan otomatis berulang setiap minggu untuk seluruh {membershipPackage.totalSessions} sesi membership.</p>
        </div>
        <span className="shrink-0 rounded-full bg-[#F3F8E8] px-2.5 py-1 text-[10px] font-bold text-obc-green">{membershipPackage.totalSessions} sesi</span>
      </div>

      {activeSession.bookingDate ? (
        <div className="mt-5 rounded-xl border border-obc-border bg-[#FDFCF7] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] text-obc-muted">Tanggal awal jadwal berulang</p>
              <p className="mt-1 font-heading text-[15px] font-bold text-obc-charcoal">{formatBookingDate(activeSession.bookingDate)}</p>
            </div>
            <button
              type="button"
              onClick={onResetSchedule}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-obc-border bg-white px-3 text-[11px] font-semibold text-obc-charcoal transition-colors hover:border-obc-green hover:bg-[#F3F8E8]"
            >
              <RotateCcw size={14} /> Ganti tanggal awal
            </button>
          </div>
          <p className="mt-4 text-[12px] font-semibold text-obc-charcoal">Pilih jam mulai untuk seluruh sesi</p>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {timeOptions.map((time) => (
                <button key={time} type="button" disabled={unavailable(time)} onClick={() => chooseTime(time)} className={`h-10 rounded-lg border text-[12px] font-semibold ${activeSession.startTime === time && !unavailable(time) ? "border-obc-green bg-obc-green text-white" : unavailable(time) ? "cursor-not-allowed border-red-200 bg-red-50 text-obc-red" : "border-obc-border bg-white text-obc-charcoal hover:border-obc-green"}`}>{time}</button>
            ))}
          </div>
            {availabilityLoading && <p className="mt-3 text-center text-[11px] text-obc-muted">Memeriksa ketersediaan semua sesi...</p>}
            {availabilityError && <p role="alert" className="mt-3 text-center text-[11px] text-obc-red">Ketersediaan jadwal gagal dimuat. Coba muat ulang halaman.</p>}
          {activeSession.startTime && <p className="mt-3 text-center text-[11px] font-semibold text-obc-green">Dipilih: {activeSession.startTime} – {activeSession.endTime}</p>}
        </div>
      ) : (
        <p className="mt-5 rounded-lg border border-dashed border-obc-border py-8 text-center text-[12px] text-obc-muted">Pilih tanggal pada kalender di samping untuk menampilkan pilihan jam.</p>
      )}
    </section>
  );
}
