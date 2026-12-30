import { CalendarDays, CheckCircle2, Clock3, MapPin, UserRound } from "lucide-react";
import type { AdminFullDayBookingResult } from "../../services/sport/SportService";

interface FullDayBookingSuccessProps {
  result: AdminFullDayBookingResult;
  onClose: () => void;
}

export default function FullDayBookingSuccess({ result, onClose }: FullDayBookingSuccessProps) {
  return (
    <div className="space-y-5 p-5 sm:p-7">
      <div role="status" className="flex items-start gap-3 rounded-xl border border-[#CFE0C7] bg-[#F3F8E8] p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#DDF0C6] text-[#315D2C]">
          <CheckCircle2 size={22} aria-hidden="true" />
        </span>
        <div>
          <h3 className="font-heading text-sm font-bold text-[#264C25]">Reservasi berhasil disimpan</h3>
          <p className="mt-1 text-xs leading-5 text-[#52634A]">{result.message}</p>
        </div>
      </div>
+      <dl className="grid gap-3 rounded-xl border border-obc-border p-4 sm:grid-cols-2">
+        <div className="flex items-start gap-2.5">
+          <MapPin size={16} className="mt-0.5 shrink-0 text-obc-green" />
+          <div>
+            <dt className="text-[10px] uppercase tracking-wide text-obc-muted">Lapangan</dt>
+            <dd className="mt-1 text-xs font-semibold text-obc-charcoal">{result.resource.name}</dd>
+          </div>
+        </div>
+        <div className="flex items-start gap-2.5">
+          <CalendarDays size={16} className="mt-0.5 shrink-0 text-obc-green" />
+          <div>
+            <dt className="text-[10px] uppercase tracking-wide text-obc-muted">Tanggal</dt>
+            <dd className="mt-1 text-xs font-semibold text-obc-charcoal">{result.bookingDate}</dd>
+          </div>
+        </div>
+        <div className="flex items-start gap-2.5">
+          <Clock3 size={16} className="mt-0.5 shrink-0 text-obc-green" />
+          <div>
+            <dt className="text-[10px] uppercase tracking-wide text-obc-muted">Waktu</dt>
+            <dd className="mt-1 text-xs font-semibold text-obc-charcoal">{result.startTime}–{result.endTime}</dd>
+          </div>
+        </div>
+        <div className="flex items-start gap-2.5">
+          <UserRound size={16} className="mt-0.5 shrink-0 text-obc-green" />
+          <div>
+            <dt className="text-[10px] uppercase tracking-wide text-obc-muted">Pelanggan</dt>
+            <dd className="mt-1 text-xs font-semibold text-obc-charcoal">{result.customer?.name ?? result.guest?.name ?? "-"}</dd>
+            <dd className="mt-0.5 text-[11px] text-obc-muted">
+              {result.customer?.email ?? result.guest?.email ?? result.customer?.phone ?? result.guest?.phone ?? ""}
+            </dd>
+          </div>
        </div>
      </dl>
      <div className="rounded-xl bg-[#F7F8F4] px-4 py-3">
        <p className="text-[10px] uppercase tracking-wide text-obc-muted">ID booking utama</p>
        <p className="mt-1 break-all font-mono text-xs font-semibold text-obc-charcoal">{result.bookingId}</p>
        <p className="mt-2 text-[11px] text-obc-muted">{result.bookingIds.length} unit kapasitas terisi</p>
      </div>
      <button type="button" onClick={onClose} className="h-11 w-full rounded-xl bg-obc-green text-sm font-semibold text-white transition-colors hover:bg-[#162A17]">
        Selesai
      </button>
    </div>
  );
}
