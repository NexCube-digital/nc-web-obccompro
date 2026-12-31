import { useEffect, useState } from "react";
import { sportService } from "../../../services/sport/SportService";
import type { InvoiceBookingDetails } from "../../../services/admin/invoiceService";

export type InvoiceMembershipSession = {
  id: string;
  facilityName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
};

export default function useInvoiceMembershipSessions(
  booking: InvoiceBookingDetails | null,
) {
  const [sessions, setSessions] = useState<InvoiceMembershipSession[]>([]);
  const bookingId = booking?.id ?? "";
  const bookingNotes = booking?.notes ?? "";
  const bookingDate = booking?.bookingDate ?? "";
  const startTime = booking?.startTime ?? "";
  const endTime = booking?.endTime ?? "";
  const facilityName = booking?.resource.name ?? "";

  useEffect(() => {
    if (!bookingId || !bookingNotes.includes("Invoice membership")) {
      setSessions([]);
      return;
    }

    const currentSession = {
      id: bookingId,
      facilityName,
      bookingDate,
      startTime,
      endTime,
    };
    const invoiceNumber = bookingNotes.match(/\bINV-\d{6}-\d{6}\b/)?.[0];
    setSessions([currentSession]);
    if (!invoiceNumber) return;

    let active = true;
    void sportService
      .getBookingsByInvoiceNumber(invoiceNumber)
      .then((data) => {
        if (!active) return;
        const relatedSessions = data
          .map((item) => ({
            id: item.id,
            facilityName: item.resource.name,
            bookingDate: item.bookingDate,
            startTime: item.startTime,
            endTime: item.endTime,
          }))
          .sort((first, second) =>
            `${first.bookingDate} ${first.startTime}`.localeCompare(
              `${second.bookingDate} ${second.startTime}`,
            ),
          );

        if (relatedSessions.length) setSessions(relatedSessions);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [bookingId, bookingNotes, bookingDate, startTime, endTime, facilityName]);

  return sessions;
}