import { useEffect, useMemo, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import type { CourtResource } from "../../services/sport/courtService";
import {
  invoiceService,
  toPricingPaymentMethod,
  type InvoicePaymentMethod,
} from "../../services/admin/invoiceService";
import type { MembershipPackage } from "../../services/sport/SportService";
import { toLocalDateKey } from "../../../../utils/formatters";
import type { MembershipSessionDraft } from "./membership/MembershipScheduleSection";

type MembershipDraft = {
  package: MembershipPackage;
  sessions: MembershipSessionDraft[];
};

const MEMBERSHIP_SERVICE_FEES: Partial<Record<InvoicePaymentMethod, number>> = {
  credit_card: 4900,
  qris: 700,
  gopay: 2000,
  shopeepay: 2000,
  dana: 1500,
  ovo: 1500,
};

interface UseInvoiceMembershipProps {
  initialMembership?: MembershipDraft | null;
  facilities: CourtResource[];
  facilitiesLoaded: boolean;
  resourceId: string;
  selectedSportType: string;
  chooseFacility: (resourceId: string, sportType?: string) => void;
  sessions: MembershipSessionDraft[];
  setSessions: (sessions: MembershipSessionDraft[]) => void;
  paymentMethod: InvoicePaymentMethod | "";
  setAmount: (amount: number) => void;
  setServiceFee: (amount: number) => void;
}

export default function useInvoiceMembership({
  initialMembership,
  facilities,
  facilitiesLoaded,
  resourceId,
  selectedSportType,
  chooseFacility,
  sessions,
  setSessions,
  paymentMethod,
  setAmount,
  setServiceFee,
}: UseInvoiceMembershipProps) {
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [pricedMembershipKey, setPricedMembershipKey] = useState("");
  const selectedSession = sessions.find((session) =>
    session.bookingDate && session.startTime && session.endTime,
  );
  const sportType = initialMembership?.package.sportType ?? selectedSportType;
  const membershipPricingKey = initialMembership && paymentMethod && selectedSession && resourceId && sportType
    ? JSON.stringify([
        initialMembership.package.id,
        initialMembership.package.memberPrice,
        resourceId,
        sportType,
        paymentMethod,
        selectedSession.bookingDate,
        selectedSession.startTime,
        selectedSession.endTime,
      ])
    : "";
  const serviceFeeReady = Boolean(membershipPricingKey && membershipPricingKey === pricedMembershipKey);
  const packageSports = useMemo(() => {
    if (!initialMembership) return [];
    return initialMembership.package.sportTypes?.length
      ? initialMembership.package.sportTypes
      : initialMembership.package.sportType
        ? [initialMembership.package.sportType]
        : [];
  }, [initialMembership]);
  const compatibleFacilities = useMemo(() =>
    !packageSports.length
      ? facilities
      : facilities.filter((facility) =>
          packageSports.some((sport) => facility.sportTypes.includes(sport)),
        ),
  [facilities, packageSports]);
  const calendarRange = useMemo(() => ({
    from: toLocalDateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1)),
    to: toLocalDateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0)),
  }), [calendarMonth]);
  const calendarQuery = useQuery({
    queryKey: ["invoice-membership-calendar", resourceId, calendarRange.from, calendarRange.to],
    queryFn: ({ signal }) => invoiceService.getFacilityCalendar(
      resourceId,
      calendarRange.from,
      calendarRange.to,
      signal,
    ),
    enabled: Boolean(initialMembership && resourceId),
    staleTime: 30_000,
  });
  const availabilityQueries = useQueries({
    queries: sessions.map((session) => ({
      queryKey: ["invoice-membership-availability", resourceId, session.bookingDate, selectedSportType],
      queryFn: ({ signal }: { signal: AbortSignal }) => invoiceService.getFacilityAvailability(
        resourceId,
        session.bookingDate,
        selectedSportType,
        false,
        signal,
      ),
      enabled: Boolean(initialMembership && resourceId && selectedSportType && session.bookingDate),
      staleTime: 10_000,
    })),
  });
  const availabilityByDate = new Map(
    sessions.flatMap((session, index) => {
      const slots = availabilityQueries[index]?.data?.slots;
      return session.bookingDate && slots ? [[session.bookingDate, slots] as const] : [];
    }),
  );
  const availabilityLoading = sessions.some((session, index) =>
    Boolean(session.bookingDate && availabilityQueries[index]?.isPending),
  );
  const availabilityError = sessions.some((session, index) =>
    Boolean(session.bookingDate && availabilityQueries[index]?.isError),
  );
  const calendarDates = calendarQuery.data?.dates ?? [];
  const bookedDates = calendarDates
    .filter((date) => date.hasBookings)
    .map((date) => new Date(`${date.date}T00:00:00`));
  const unavailableDates = calendarDates
    .filter((date) => ["full", "closed", "maintenance"].includes(date.status))
    .map((date) => new Date(`${date.date}T00:00:00`));

  useEffect(() => {
    if (!initialMembership || !facilitiesLoaded) return;
    const packageResourceId = initialMembership.package.resourceId ?? initialMembership.package.resource?.id;
    if (packageResourceId) {
      chooseFacility(packageResourceId, initialMembership.package.sportType ?? packageSports[0]);
      return;
    }
    if (!resourceId && compatibleFacilities.length === 1) {
      chooseFacility(compatibleFacilities[0].id, initialMembership.package.sportType ?? packageSports[0]);
    }
  }, [initialMembership, facilitiesLoaded, chooseFacility, packageSports, compatibleFacilities, resourceId]);

  useEffect(() => {
    if (!initialMembership) return;
    setAmount(initialMembership.package.memberPrice);
  }, [initialMembership, setAmount]);

  useEffect(() => {
    if (!initialMembership) return;
    const packagePrice = initialMembership.package.memberPrice;
    setServiceFee(0);
    setAmount(packagePrice);
    if (!paymentMethod || !selectedSession || !resourceId || !sportType) return;

    let active = true;
    void invoiceService.previewBookingPrice({
      resourceId,
      bookingDate: selectedSession.bookingDate,
      startTime: selectedSession.startTime,
      endTime: selectedSession.endTime,
      sportType,
      paymentChannel: paymentMethod,
      ...(toPricingPaymentMethod(paymentMethod)
        ? { paymentMethod: toPricingPaymentMethod(paymentMethod) }
        : {}),
    }).then((preview) => {
      if (!active) return;
      const membershipFee = MEMBERSHIP_SERVICE_FEES[paymentMethod] ?? preview.adminFee;
      setServiceFee(membershipFee);
      setAmount(packagePrice + membershipFee);
      setPricedMembershipKey(membershipPricingKey);
    }).catch((error: unknown) => {
      if (active) {
        toast.error(error instanceof Error ? error.message : "Biaya layanan membership gagal dihitung.");
      }
    });

    return () => {
      active = false;
    };
  }, [initialMembership, selectedSession?.bookingDate, selectedSession?.startTime, selectedSession?.endTime, paymentMethod, resourceId, sportType, membershipPricingKey, setAmount, setServiceFee]);

  const chooseStartDate = (date: string, todayKey: string) => {
    if (!initialMembership) return;
    if (date < todayKey) {
      toast.error("Tanggal yang dipilih tidak boleh sebelum hari ini.");
      return;
    }
    const dayOfWeek = new Date(`${date}T00:00:00`).getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    if (initialMembership.package.dayOption === "weekday" && isWeekend) {
      toast.error("Paket ini hanya dapat dijadwalkan pada weekday.");
      return;
    }
    if (initialMembership.package.dayOption === "weekend" && !isWeekend) {
      toast.error("Paket ini hanya dapat dijadwalkan pada weekend.");
      return;
    }
    const expiry = new Date(`${date}T00:00:00`);
    expiry.setDate(expiry.getDate() + initialMembership.package.validityDays);
    const expiryKey = toLocalDateKey(expiry);
    const recurringDates = Array.from({ length: initialMembership.package.totalSessions }, (_, index) => {
      const recurringDate = new Date(`${date}T00:00:00`);
      recurringDate.setDate(recurringDate.getDate() + index * 7);
      return toLocalDateKey(recurringDate);
    });
    if (recurringDates.some((recurringDate) => recurringDate > expiryKey)) {
      toast.error(`Jumlah sesi melebihi masa aktif paket hingga ${expiryKey}. Pilih tanggal awal yang lebih dekat.`);
      return;
    }
    setSessions(recurringDates.map((bookingDate) => ({ bookingDate, startTime: "", endTime: "" })));
  };

  return {
    calendarMonth,
    setCalendarMonth,
    serviceFeeReady,
    packageSports,
    compatibleFacilities,
    calendarQuery,
    availabilityByDate,
    availabilityLoading,
    availabilityError,
    bookedDates,
    unavailableDates,
    chooseStartDate,
  };
}