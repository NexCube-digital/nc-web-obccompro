import { toast } from "sonner";
import type { MembershipPackage } from "../../../services/sport/SportService";
import { formatBookingDate } from "../../../../../utils/formatters";

export type MembershipSessionDraft = {
  bookingDate: string;
  startTime: string;
  endTime: string;
};

type Props = {
  membershipPackage: MembershipPackage;
  sessions: MembershipSessionDraft[];
  activeSessionIndex: number;
  onActiveSessionChange: (index: number) => void;
  onSessionsChange: (sessions: MembershipSessionDraft[]) => void;
};

const timeToMinutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

const minutesToTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export default function MembershipScheduleSection({
  membershipPackage,
  sessions,
  activeSessionIndex,
  onActiveSessionChange,
  onSessionsChange,
}: Props) {
  const activeSession = sessions[activeSessionIndex] ?? { bookingDate: "", startTime: "", endTime: "" };
  const startMinute = membershipPackage.startTime ? timeToMinutes(membershipPackage.startTime) : 7 * 60;
  const endMinute = membershipPackage.endTime
    ? membershipPackage.endTime === "24:00" ? 24 * 60 : timeToMinutes(membershipPackage.endTime)
    : 24 * 60;
  const duration = membershipPackage.sportType === "sepakbola" ? 120 : 60;
  const timeOptions: string[] = [];
  for (let minute = startMinute; minute + duration <= endMinute; minute += 60) timeOptions.push(minutesToTime(minute));

  const updateSession = (patch: Partial<MembershipSessionDraft>) => {
    onSessionsChange(sessions.map((session, index) => index === activeSessionIndex ? { ...session, ...patch } : session));
  };

  const unavailable = (time: string) => {
    const start = timeToMinutes(time);
    const end = start + duration;
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (activeSession.bookingDate === todayKey && start <= now.getHours() * 60 + now.getMinutes()) return true;
    return sessions.some((session, index) => {
      if (index === activeSessionIndex || session.bookingDate !== activeSession.bookingDate || !session.startTime || !session.endTime) return false;
      return start < timeToMinutes(session.endTime) && end > timeToMinutes(session.startTime);
    });
  };

  const chooseTime = (time: string) => {
    if (unavailable(time)) {
      toast.error("Waktu ini tidak tersedia atau bentrok dengan sesi lain.");
      return;
    }
    const end = timeToMinutes(time) + duration;
    updateSession({ startTime: time, endTime: minutesToTime(end) });
  };

  return (
    <section className="rounded-xl border border-obc-border bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-heading text-[15px] font-bold text-obc-charcoal">Pilih jadwal sesi {activeSessionIndex + 1}</h3>
          <p className="mt-1 text-[11px] text-obc-muted">Pilih tanggal, lalu jam yang tersedia untuk sesi ini.</p>
        </div>
        <span className="shrink-0 rounded-full bg-[#F3F8E8] px-2.5 py-1 text-[10px] font-bold text-obc-green">{activeSessionIndex + 1}/{membershipPackage.totalSessions}</span>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {sessions.map((session, index) => {
          const complete = Boolean(session.bookingDate && session.startTime && session.endTime);
          const dateLabel = session.bookingDate
            ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(new Date(`${session.bookingDate}T00:00:00`))
            : "Belum dipilih";
          return (
            <button key={index} type="button" onClick={() => onActiveSessionChange(index)} className={`min-h-12 min-w-30 shrink-0 rounded-lg border px-3 py-1.5 text-left ${activeSessionIndex === index ? "border-obc-green bg-obc-green text-white" : complete ? "border-obc-green bg-[#F3F8E8] text-obc-green" : "border-obc-border bg-white text-obc-charcoal"}`}>
              <span className="block text-[10px] font-bold">Sesi {index + 1}</span>
              <span className={`mt-0.5 block text-[9px] ${activeSessionIndex === index ? "text-white/90" : "opacity-75"}`}>
                {complete ? `${dateLabel} · ${session.startTime}-${session.endTime}` : dateLabel}
              </span>
            </button>
          );
        })}
      </div>

      {activeSession.bookingDate ? (
        <div className="mt-5 rounded-xl border border-obc-border bg-[#FDFCF7] p-4">
          <p className="text-[11px] text-obc-muted">Tanggal sesi {activeSessionIndex + 1}</p>
          <p className="mt-1 font-heading text-[15px] font-bold text-obc-charcoal">{formatBookingDate(activeSession.bookingDate)}</p>
          <p className="mt-4 text-[12px] font-semibold text-obc-charcoal">Pilih jam mulai</p>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {timeOptions.map((time) => (
              <button key={time} type="button" disabled={unavailable(time)} onClick={() => chooseTime(time)} className={`h-10 rounded-lg border text-[12px] font-semibold ${activeSession.startTime === time ? "border-obc-green bg-obc-green text-white" : unavailable(time) ? "cursor-not-allowed border-obc-border bg-[#F1F1EF] text-obc-muted" : "border-obc-border bg-white text-obc-charcoal hover:border-obc-green"}`}>{time}</button>
            ))}
          </div>
          {activeSession.startTime && <p className="mt-3 text-center text-[11px] font-semibold text-obc-green">Dipilih: {activeSession.startTime} – {activeSession.endTime}</p>}
        </div>
      ) : (
        <p className="mt-5 rounded-lg border border-dashed border-obc-border py-8 text-center text-[12px] text-obc-muted">Pilih tanggal pada kalender di samping untuk menampilkan pilihan jam.</p>
      )}
    </section>
  );
}
