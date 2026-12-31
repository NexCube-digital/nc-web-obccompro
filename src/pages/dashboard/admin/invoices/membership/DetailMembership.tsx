import { useEffect, useState } from "react";
import { CalendarDays, PackageCheck } from "lucide-react";
import type { Invoice, InvoiceBookingDetails } from "../../../services/admin/invoiceService";
import { formatLongIdDate as formatDate } from "../../../../../utils/formatters";

type MembershipSession = {
  sessionNumber: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
};

interface DetailMembershipProps {
  invoice: Invoice;
  booking: InvoiceBookingDetails | null;
  relatedSessions: Array<{ bookingDate: string; startTime: string; endTime: string }>;
  loadingBooking: boolean;
}

export function isMembershipInvoiceDetails(
  invoice: Invoice,
  booking: InvoiceBookingDetails | null,
) {
  const breakdown = invoice.priceBreakdown ?? [];
  const membershipText = [
    invoice.description ?? "",
    booking?.notes ?? "",
    ...breakdown.map((item) => item.name),
  ].join(" ");
  return /membership|paket\s+keanggotaan/i.test(membershipText)
    || breakdown.some((item) => /-\s*\d+\s+sesi$/i.test(item.name));
}

export default function DetailMembership({
  invoice,
  booking,
  relatedSessions,
  loadingBooking,
}: DetailMembershipProps) {
  const breakdown = invoice.priceBreakdown ?? [];
  const isMembershipInvoice = isMembershipInvoiceDetails(invoice, booking);
  const membershipBreakdownItem = breakdown.find((item) => /-\s*\d+\s+sesi$/i.test(item.name));
  const membershipSessionMatch = membershipBreakdownItem?.name.match(/-\s*(\d+)\s+sesi$/i);
  const membershipName = membershipBreakdownItem
    ? membershipBreakdownItem.name.replace(/\s+-\s*\d+\s+sesi$/i, "")
    : invoice.description?.match(/Paket membership:\s*(.+)/i)?.[1]?.split("\n")?.[0]?.trim()
      ?? invoice.description?.match(/membership\s+(.+)/i)?.[1]?.trim()
      ?? (isMembershipInvoice ? "Paket membership" : "");
  const describedSessions = (invoice.description ?? "")
    .split(/\r?\n/)
    .map((line) => line.match(/^Sesi\s+(\d+):\s*(.+?)\s+·\s*(\d{1,2}:\d{2})-(\d{1,2}:\d{2})\s*$/i))
    .filter((match): match is RegExpMatchArray => Boolean(match))
    .map((match) => ({
      sessionNumber: match[1],
      bookingDate: match[2],
      startTime: match[3],
      endTime: match[4],
    }));
  const sessions: MembershipSession[] = relatedSessions.length
    ? relatedSessions.map((session, index) => ({ sessionNumber: String(index + 1), ...session }))
    : describedSessions;
  const [showAllSessions, setShowAllSessions] = useState(false);

  useEffect(() => {
    setShowAllSessions(false);
  }, [invoice.id]);

  return (
    <section className="rounded-lg border border-obc-border p-4">
      <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-obc-charcoal">
        <PackageCheck size={16} className="text-obc-green" />
        Paket membership
      </h3>
      {loadingBooking ? (
        <p role="status" className="mt-3 text-[13px] text-obc-muted">Memuat booking...</p>
      ) : booking ? (
        <dl className="mt-3 space-y-3 text-[13px]">
          <div>
            <dt className="text-[11px] text-obc-muted">Nama paket</dt>
            <dd className="mt-0.5 font-semibold text-obc-charcoal">{membershipName}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-obc-muted">Lapangan</dt>
            <dd className="mt-0.5 font-medium text-obc-charcoal">{booking.resource.name}</dd>
          </div>
          {sessions.length > 0 ? (
            <div>
              <dt className="text-[11px] text-obc-muted">Jadwal sesi ({sessions.length} sesi)</dt>
              <dd className="mt-2 space-y-2">
                {(showAllSessions ? sessions : []).map((session) => (
                  <div key={session.sessionNumber} className="flex items-start gap-2 rounded-lg border border-obc-border px-3 py-2">
                    <CalendarDays size={14} className="mt-0.5 shrink-0 text-obc-green" />
                    <div>
                      <p className="font-medium text-obc-charcoal">Sesi {session.sessionNumber}</p>
                      <p className="mt-0.5 text-[11px] text-obc-muted">{formatDate(session.bookingDate)} · {session.startTime}-{session.endTime}</p>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setShowAllSessions((current) => !current)}
                  className="w-full rounded-lg border border-obc-border px-3 py-2 text-[12px] font-semibold text-obc-green transition-colors hover:bg-[#F3F8E8]"
                >
                  {showAllSessions ? "Sembunyikan jadwal sesi" : `Lihat jadwal sesi (${sessions.length} sesi)`}
                </button>
              </dd>
            </div>
          ) : membershipSessionMatch ? (
            <div>
              <dt className="text-[11px] text-obc-muted">Jumlah sesi</dt>
              <dd className="mt-0.5 font-medium text-obc-charcoal">{membershipSessionMatch[1]} sesi</dd>
              {showAllSessions && (
                <p className="mt-2 rounded-lg border border-obc-border px-3 py-2 text-[11px] text-obc-muted">
                  Sesi 1: {formatDate(booking.bookingDate)} · {booking.startTime}-{booking.endTime}
                </p>
              )}
              <button
                type="button"
                onClick={() => setShowAllSessions((current) => !current)}
                className="mt-2 w-full rounded-lg border border-obc-border px-3 py-2 text-[12px] font-semibold text-obc-green transition-colors hover:bg-[#F3F8E8]"
              >
                {showAllSessions ? "Sembunyikan jadwal sesi" : `Lihat jadwal sesi (${membershipSessionMatch[1]} sesi)`}
              </button>
            </div>
          ) : null}
        </dl>
      ) : (
        <p className="mt-3 text-[13px] text-obc-muted">
          {invoice.bookingId ? "Detail booking tidak tersedia." : "Invoice ini tidak tertaut ke booking."}
        </p>
      )}
    </section>
  );
}
