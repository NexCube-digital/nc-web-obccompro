import { ArrowLeft, Receipt } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  courtService,
  type CourtResource,
} from "../../services/sport/courtService";
import {
  customerService,
  type CustomerRecord,
} from "../../services/cms/customerService";
import {
  type Invoice,
  type InvoicePaymentMethod,
  type PriceBreakdownItem,
} from "../../services/admin/invoiceService";
import InvoiceBookingStep from "./BookingStep";
import InvoiceClientDetails from "./ClientDetails";
import InvoiceSummary from "./Summary";
import PaymentMethod from "./payment/PaymentMethod";
import useInvoiceSubmission, {
  DISCOUNT_ITEM,
  generateInvoiceNumber,
  SERVICE_FEE_ITEM,
} from "../../components/hooks/useInvoiceSubmission";
import useInvoiceBookingSchedule from "../../components/hooks/useInvoiceBookingSchedule";
import { formatBookingDate } from "../../../../utils/formatters";
import FormGuidelines from "../../../../components/ui/FormGuidelines";
import { sportService, type MembershipPackage, type PricingPackage } from "../../services/sport/SportService";
import BookingCalendar from "../../sport/booking/BookingCalendar";
import MembershipScheduleSection from "./membership/MembershipScheduleSection";

const EMPTY_CUSTOMERS: CustomerRecord[] = [];
const EMPTY_FACILITIES: CourtResource[] = [];

const timeToMinutes = (time: string | null) => {
  if (!time) return null;
  if (time === "24:00") return 24 * 60;
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

const isAdditionalPackageCompatible = (base: MembershipPackage, candidate: PricingPackage) => {
  if (candidate.sportType && candidate.sportType !== base.sportType) return false;

  if (
    base.dayOption !== "no_preference" &&
    candidate.dayOption !== "no_preference" &&
    base.dayOption !== candidate.dayOption
  ) return false;

  const baseStart = timeToMinutes(base.startTime);
  const baseEnd = timeToMinutes(base.endTime);
  const candidateStart = timeToMinutes(candidate.startTime);
  const candidateEnd = timeToMinutes(candidate.endTime);

  if (baseStart !== null && baseEnd !== null && candidateStart !== null && candidateEnd !== null) {
    if (baseStart >= candidateEnd || candidateStart >= baseEnd) return false;
  }

  return true;
};

interface InvoiceFormProps {
  initialBooking?: BookingInvoiceDraft | null;
  initialMembership?: MembershipInvoiceDraft | null;
  onClose: () => void;
  onSaved: (invoice: Invoice) => void;
}

export type BookingInvoiceDraft = {
  resourceId: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  sportType: string;
};

export type MembershipInvoiceDraft = {
  package: MembershipPackage;
  sessions: Array<{ bookingDate: string; startTime: string; endTime: string }>;
};

export default function InvoiceForm({
  initialBooking,
  initialMembership,
  onClose,
  onSaved,
}: InvoiceFormProps) {
  const [activeStep, setActiveStep] = useState(1);
  const [membershipSessions, setMembershipSessions] = useState(initialMembership?.sessions ?? []);
  const [additionalMembershipPackages, setAdditionalMembershipPackages] = useState<PricingPackage[]>([]);
  const [showAdditionalPackages, setShowAdditionalPackages] = useState(false);
  const [activeMembershipSession, setActiveMembershipSession] = useState(0);
  const [membershipCalendarMonth, setMembershipCalendarMonth] = useState(() => new Date());
  const [membershipWindowStart, setMembershipWindowStart] = useState(initialMembership?.sessions.find((session) => session.bookingDate)?.bookingDate ?? "");
  const [invoiceNumber, setInvoiceNumber] = useState(generateInvoiceNumber());
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [manualClientDraft, setManualClientDraft] = useState(() => ({
    clientName: "",
    clientEmail: "",
    phone: "",
  }));
  const [amount, setAmount] = useState(initialMembership?.package.memberPrice ?? 0);
  const [paymentMethod, setPaymentMethod] = useState<InvoicePaymentMethod | "">("");
  const service = "";
  const description = "";
  const initialIssueDate = initialBooking?.bookingDate ?? "";
  const dueDate = "";
  const initialPriceBreakdown: PriceBreakdownItem[] = [];
  const [serviceFee, setServiceFee] = useState(
    () => initialPriceBreakdown.find((item) => item.name === SERVICE_FEE_ITEM)?.subtotal ?? 0,
  );
  const [discountAmount, setDiscountAmount] = useState(
    () => initialPriceBreakdown.find((item) => item.name === DISCOUNT_ITEM)?.subtotal ?? 0,
  );
  const [items, setItems] = useState<PriceBreakdownItem[]>(() =>
    initialPriceBreakdown.filter(
      (item) => item.name !== SERVICE_FEE_ITEM && item.name !== DISCOUNT_ITEM,
    ),
  );
  const choicesQuery = useQuery({
    queryKey: ["invoice-form-facilities"],
    queryFn: () => courtService.getResources(),
    staleTime: 5 * 60 * 1000,
  });
  const customersQuery = useQuery({
    queryKey: ["invoice-form-customers"],
    queryFn: () => customerService.getCustomers({ page: 1, limit: 100 }),
    staleTime: 5 * 60 * 1000,
  });
  const membershipPackagesQuery = useQuery({
    queryKey: ["invoice-additional-pricing-packages"],
    queryFn: () => sportService.getPricingPackages({ page: 1, limit: 100, status: "active" }),
    enabled: Boolean(initialMembership),
    staleTime: 5 * 60 * 1000,
  });
  const customers = customersQuery.data?.items ?? EMPTY_CUSTOMERS;
  const facilities = choicesQuery.data ?? EMPTY_FACILITIES;
  const availableAdditionalPackages = useMemo(() => {
    if (!initialMembership) return [];
    return (membershipPackagesQuery.data?.data ?? []).filter((pkg) =>
      isAdditionalPackageCompatible(initialMembership.package, pkg),
    );
  }, [initialMembership, membershipPackagesQuery.data]);
  const facilitiesLoaded = !choicesQuery.isPending;
  const bookingSchedule = useInvoiceBookingSchedule({
    initialBooking,
    initialIssueDate,
    facilities,
    setAmount,
    setServiceFee,
    setDiscountAmount,
    setItems,
  });
  const {
    issueDate,
    bookingCalendarMonth,
    setBookingCalendarMonth,
    resourceId,
    startTime,
    endTime,
    durationSlots,
    selectedFacility,
    selectedSportType,
    loadingCalendarDates,
    loadingAvailability,
    availabilitySlots,
    bookedDateValues,
    unavailableDateValues,
    today,
    todayKey,
    slotMinutes,
    durationMinutes,
    isRangeAvailable,
    durationOptions,
    availableStartSlots,
    timePeriods,
    chooseFacility,
    chooseSportType,
    chooseBookingDate,
    chooseDuration,
    chooseStartTime,
  } = bookingSchedule;
  const [contactId, setContactId] = useState("");
  const [clientMode, setClientMode] = useState<"manual" | "registered">(
    "manual",
  );
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const selectedRegisteredCustomer =
    customers.find((customer) => customer.id === selectedCustomerId) ?? null;

  useEffect(() => {
    if (choicesQuery.error) {
      toast.error(
        choicesQuery.error instanceof Error
          ? choicesQuery.error.message
          : "Data pilihan gagal dimuat.",
      );
    }
  }, [choicesQuery.error]);

  useEffect(() => {
    if (customersQuery.error) {
      toast.error(
        customersQuery.error instanceof Error
          ? customersQuery.error.message
          : "Daftar pelanggan gagal dimuat.",
      );
    }
  }, [customersQuery.error]);


  const formSteps = [
    { id: 1, title: "Data klien", subtitle: "Penerima tagihan" },
    { id: 2, title: "Detail booking", subtitle: "Lapangan dan jadwal" },
    { id: 3, title: "Informasi pembayaran", subtitle: "Metode dan ketentuan" },
  ];
  const visibleFormSteps = formSteps;

  const validateStep = (step: number) => {
    if (step === 1) {
      if (clientMode === "registered" && !selectedCustomerId) {
        toast.error("Pilih pelanggan terdaftar terlebih dahulu.");
        return false;
      }
      const phoneIsValid =
        clientMode === "registered"
          ? !phone || /^(?:08[1-9]\d{7,10}|628[1-9]\d{7,10})$/.test(phone)
          : /^(?:08[1-9]\d{7,10}|628[1-9]\d{7,10})$/.test(phone);
      if (
        !clientName.trim() ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim()) ||
        !phoneIsValid
      ) {
        toast.error(
          "Lengkapi nama, email yang valid, dan nomor telepon Indonesia yang valid.",
        );
        return false;
      }
    }
    if (step === 2) {
      if (initialMembership) {
        if (!resourceId) {
          toast.error("Pilih lapangan untuk paket membership terlebih dahulu.");
          return false;
        }
        if (!initialMembership.package.sportType && !selectedSportType) {
          toast.error("Pilih jenis olahraga untuk paket membership terlebih dahulu.");
          return false;
        }
        if (membershipSessions.length !== initialMembership.package.totalSessions || membershipSessions.some((session) => !session.bookingDate || !session.startTime || !session.endTime)) {
          toast.error("Lengkapi tanggal dan jam untuk seluruh sesi membership.");
          return false;
        }
        const toMinutes = (time: string) => { const [h, m] = time.split(":").map(Number); return h * 60 + m };
        for (let i = 0; i < membershipSessions.length; i += 1) {
          const a = membershipSessions[i];
          if (toMinutes(a.endTime) <= toMinutes(a.startTime)) {
            toast.error(`Sesi ${i + 1} memiliki jam selesai yang tidak valid.`);
            return false;
          }
          for (let j = i + 1; j < membershipSessions.length; j += 1) {
            const b = membershipSessions[j];
            if (a.bookingDate === b.bookingDate && toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime)) {
              toast.error(`Sesi ${i + 1} dan ${j + 1} bentrok pada tanggal yang sama.`);
              return false;
            }
          }
        }
        return true;
      }
      if (!resourceId || !issueDate || !startTime || !endTime) {
        toast.error("Pilih lapangan, tanggal, dan slot waktu terlebih dahulu.");
        return false;
      }
      if (!isRangeAvailable(startTime, durationMinutes)) {
        toast.error(
          "Rentang waktu ini tidak lagi tersedia. Silakan pilih slot lain.",
        );
        return false;
      }
    }
    if (step === 3) {
      if (!paymentMethod) {
        toast.error("Pilih metode pembayaran terlebih dahulu.");
        return false;
      }
      if (!Number.isInteger(amount) || amount <= 0) {
        toast.error("Nominal invoice harus lebih dari 0.");
        return false;
      }
    }
    return true;
  };

  const moveToStep = (nextStep: number) => {
    if (nextStep > activeStep) {
      for (
        let step = activeStep;
        step < nextStep && step < visibleFormSteps.length;
        step += 1
      ) {
        if (!validateStep(step)) return;
      }
    }
    setActiveStep(nextStep);
  };

  const loadCalendarMonth = (month: Date) => {
    setBookingCalendarMonth(month);
  };

  const { saving, handleSubmit } = useInvoiceSubmission({
    invoiceNumber,
    setInvoiceNumber,
    visibleFormSteps,
    validateStep,
    setActiveStep,
    clientName,
    clientEmail,
    phone,
    contactId,
    setAmount,
    serviceFee,
    setServiceFee,
    discountAmount,
    setDiscountAmount,
    items,
    setItems,
    service,
    description,
    issueDate,
    dueDate,
    resourceId,
    startTime,
    endTime,
    selectedSportType,
    selectedFacilityName: selectedFacility?.name,
    paymentMethod,
    membershipSessions: initialMembership ? membershipSessions : undefined,
    membershipPackage: initialMembership?.package ? {
      id: initialMembership.package.id,
      name: initialMembership.package.name,
      memberPrice: initialMembership.package.memberPrice,
      sportType: initialMembership.package.sportType,
    } : null,
    membershipAmount: initialMembership
      ? initialMembership.package.memberPrice + additionalMembershipPackages.reduce((total, pkg) => total + pkg.packagePrice, 0)
      : undefined,
    onSaved,
  });

  const inputClass =
    "mt-1 h-11 w-full rounded-lg border border-obc-border bg-[#FDFCF7] px-3 text-[13px] text-obc-charcoal outline-none transition-colors focus:border-obc-green focus:bg-white focus:ring-2 focus:ring-[#CDF178]";

  const chooseContact = (id: string) => {
    const customer = customers.find((item) => item.id === id);
    if (!customer) return;
    setClientMode("registered");
    setSelectedCustomerId(customer.id);
    setContactId("");
    setClientName(customer.name);
    setClientEmail(customer.email);
    setPhone(customer.phone?.replace(/\D/g, "") ?? "");
  };

  const updateManualClientName = (value: string) => {
    setManualClientDraft((current) => ({ ...current, clientName: value }));
    setClientName(value);
  };

  const updateManualClientEmail = (value: string) => {
    setManualClientDraft((current) => ({ ...current, clientEmail: value }));
    setClientEmail(value);
  };

  const updateManualClientPhone = (value: string) => {
    setManualClientDraft((current) => ({ ...current, phone: value }));
    setPhone(value);
  };

  const chooseClientMode = (mode: "manual" | "registered") => {
    if (mode === clientMode) return;
    if (mode === "manual") {
      setClientName(manualClientDraft.clientName);
      setClientEmail(manualClientDraft.clientEmail);
      setPhone(manualClientDraft.phone);
    } else if (selectedRegisteredCustomer) {
      setClientName(selectedRegisteredCustomer.name);
      setClientEmail(selectedRegisteredCustomer.email);
      setPhone(selectedRegisteredCustomer.phone?.replace(/\D/g, "") ?? "");
    }
    setClientMode(mode);
  };

  const bookingStepProps = {
    isEditing: false,
    invoiceBooking: null,
    loadingInvoiceBooking: false,
    facilities,
    facilitiesLoaded,
    resourceId,
    selectedFacility,
    selectedSportType,
    onChooseSportType: chooseSportType,
    onChooseFacility: chooseFacility,
    issueDate,
    formatBookingDate,
    bookingCalendarMonth,
    onCalendarMonthChange: loadCalendarMonth,
    loadingCalendarDates,
    today,
    todayKey,
    onChooseBookingDate: chooseBookingDate,
    bookedDateValues,
    unavailableDateValues,
    loadingAvailability,
    availabilitySlots,
    availableStartSlots,
    durationOptions,
    durationSlots,
    slotMinutes,
    durationMinutes,
    onChooseDuration: chooseDuration,
    startTime,
    endTime,
    timePeriods,
    isRangeAvailable,
    onChooseStartTime: chooseStartTime,
  };
  useEffect(() => {
    if (!initialMembership || !facilitiesLoaded) return;
    const packageResourceId = initialMembership.package.resourceId ?? initialMembership.package.resource?.id;
    if (packageResourceId) chooseFacility(packageResourceId, initialMembership.package.sportType ?? undefined);
  }, [initialMembership, facilitiesLoaded, chooseFacility]);

  useEffect(() => {
    if (!initialMembership) return;
    const additionalTotal = additionalMembershipPackages.reduce((total, pkg) => total + pkg.packagePrice, 0);
    setAmount(initialMembership.package.memberPrice + additionalTotal);
  }, [initialMembership, additionalMembershipPackages]);

  const isFirstMembershipSession = !membershipSessions.some((session) => session.bookingDate);
  const membershipRangeStart = isFirstMembershipSession
    ? today
    : membershipWindowStart
      ? new Date(`${membershipWindowStart}T00:00:00`)
      : today;
  const membershipRangeExpiry = new Date(membershipRangeStart);
  membershipRangeExpiry.setDate(membershipRangeExpiry.getDate() + (initialMembership?.package.validityDays ?? 0));
  const membershipDisabledWeekdays = initialMembership?.package.dayOption === "weekend"
    ? [1, 2, 3, 4, 5]
    : initialMembership?.package.dayOption === "weekday"
      ? [0, 6]
      : [];

  const showBookingCalendar = activeStep === 2 && !initialMembership;

  return (
    <div className="mx-auto max-w-6xl pb-8">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-obc-border bg-white p-4 shadow-[0_1px_2px_rgba(52,49,51,0.04)] sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green">
            <Receipt size={20} />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-obc-green">
              Invoice / Baru
            </p>
            <h2 className="mt-1 font-heading text-[21px] font-bold text-obc-charcoal sm:text-[24px]">
              {initialMembership ? "Buat invoice membership" : "Buat invoice booking"}
            </h2>
            <p className="mt-0.5 text-[12px] text-obc-muted">
              Lengkapi detail klien dan jadwal lapangan.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <FormGuidelines sections={[{ title: "Data pelanggan", items: ["Gunakan nama dan kontak pelanggan yang benar; pastikan alamat email aktif.", "Pilih pelanggan terdaftar bila tersedia agar invoice terhubung ke akun yang tepat."] }, { title: "Booking dan pembayaran", items: ["Pastikan lapangan, tanggal, jam, jenis olahraga, dan durasi sesuai reservasi.", "Periksa rincian harga, diskon, biaya layanan, serta metode pembayaran sebelum menyimpan.", "Invoice yang sudah tersimpan menjadi dokumen transaksi; koreksi seluruh data sebelum konfirmasi."] }]} />
          <button type="button" onClick={onClose} className="inline-flex h-10 items-center gap-2 rounded-lg border border-obc-border px-3 text-[13px] font-medium text-obc-charcoal transition-colors hover:bg-obc-ivory"><ArrowLeft size={15} />Kembali</button>
        </div>
      </header>
      <form
        onSubmit={handleSubmit}
        className={`grid gap-5 ${((initialMembership && (activeStep === 1 || activeStep === 2)) || showBookingCalendar || activeStep === 3) ? "lg:grid-cols-[minmax(0,1fr)_340px]" : ""}`}
      >
        <div className="space-y-5">
          <div
            role="tablist"
            aria-label="Langkah pembuatan invoice"
            className="grid grid-cols-3 gap-1 rounded-xl border border-obc-border bg-white p-1.5"
          >
            {visibleFormSteps.map((step) => {
              const active = activeStep === step.id;
              const complete = activeStep > step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => moveToStep(step.id)}
                  className={`min-w-0 rounded-lg px-2 py-2.5 text-left transition-colors sm:px-3 ${active ? "bg-[#F3F8E8] text-obc-green" : "text-obc-muted hover:bg-obc-ivory hover:text-obc-charcoal"}`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={`grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${active || complete ? "bg-obc-green text-white" : "bg-obc-ivory text-obc-muted"}`}
                    >
                      {step.id}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[11px] font-semibold sm:text-[13px]">
                        {step.title}
                      </span>
                      <span className="hidden truncate text-[10px] text-obc-muted sm:block">
                        {step.subtitle}
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {activeStep === 1 && (
            <InvoiceClientDetails
              clientMode={clientMode}
              onClientModeChange={chooseClientMode}
              customers={customers}
              customersLoading={customersQuery.isPending}
              selectedCustomerId={selectedCustomerId}
              selectedRegisteredCustomer={selectedRegisteredCustomer}
              onChooseContact={chooseContact}
              clientName={clientName}
              onClientNameChange={updateManualClientName}
              clientEmail={clientEmail}
              onClientEmailChange={updateManualClientEmail}
              phone={phone}
              onPhoneChange={updateManualClientPhone}
              invoiceNumber={invoiceNumber}
              onInvoiceNumberChange={setInvoiceNumber}
              invoiceExists={false}
              inputClass={inputClass}
            />
          )}
          {activeStep === 2 && initialMembership && (
            <div className="space-y-4">
              {(!initialMembership.package.sportType || (!initialMembership.package.resourceId && !initialMembership.package.resource)) && (
                <section className="rounded-xl border border-obc-border bg-white p-4 sm:p-5">
                  <h3 className="font-heading text-[15px] font-bold text-obc-charcoal">Pilih cakupan pesanan</h3>
                  <p className="mt-1 text-[11px] text-obc-muted">Paket cakupan semua membutuhkan pilihan olahraga dan/atau lapangan untuk jadwal booking.</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {(!initialMembership.package.resourceId && !initialMembership.package.resource) && (
                      <label className="text-[11px] font-semibold text-obc-charcoal">
                        Lapangan
                        <select
                          value={resourceId}
                          onChange={(event) => chooseFacility(event.target.value, initialMembership.package.sportType ?? undefined)}
                          className="mt-1 h-11 w-full rounded-lg border border-obc-border bg-[#FDFCF7] px-3 text-[13px] font-normal"
                        >
                          <option value="">Pilih lapangan</option>
                          {facilities
                            .filter((facility) => !initialMembership.package.sportType || facility.sportTypes.includes(initialMembership.package.sportType))
                            .map((facility) => <option key={facility.id} value={facility.id}>{facility.name}</option>)}
                        </select>
                      </label>
                    )}
                    {!initialMembership.package.sportType && (
                      <label className="text-[11px] font-semibold text-obc-charcoal">
                        Jenis olahraga
                        <select
                          value={selectedSportType}
                          onChange={(event) => chooseSportType(event.target.value)}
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
                key={`membership-session-${activeMembershipSession}`}
                membershipPackage={initialMembership.package}
                sessions={membershipSessions}
                activeSessionIndex={activeMembershipSession}
                onActiveSessionChange={setActiveMembershipSession}
                onSessionsChange={setMembershipSessions}
              />
              <section className="rounded-xl border border-obc-border bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-[15px] font-bold text-obc-charcoal">Paket tambahan</h3>
                    <p className="mt-1 text-[11px] text-obc-muted">Tambahkan paket lain ke invoice membership ini.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAdditionalPackages((current) => !current)}
                    className="h-9 rounded-lg border border-obc-green px-3 text-[12px] font-semibold text-obc-green hover:bg-[#F3F8E8]"
                  >
                    {showAdditionalPackages ? "Tutup pilihan" : "Pilih paket tambahan"}
                  </button>
                </div>
                {additionalMembershipPackages.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {additionalMembershipPackages.map((pkg) => (
                      <span key={pkg.id} className="inline-flex items-center gap-2 rounded-full bg-[#F3F8E8] px-3 py-1.5 text-[10px] font-semibold text-obc-green">
                        {pkg.name} · Rp {pkg.packagePrice.toLocaleString("id-ID")}
                        <button type="button" onClick={() => setAdditionalMembershipPackages((current) => current.filter((item) => item.id !== pkg.id))} className="text-obc-muted hover:text-obc-red" aria-label={`Hapus ${pkg.name}`}>×</button>
                      </span>
                    ))}
                  </div>
                )}
                {showAdditionalPackages && (
                  <div className="mt-4 border-t border-obc-border pt-4">
                    {membershipPackagesQuery.isPending && <p className="py-5 text-center text-[11px] text-obc-muted">Memuat paket tambahan...</p>}
                    {membershipPackagesQuery.error && (
                      <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-[11px] text-obc-red">Paket tambahan gagal dimuat.</p>
                    )}
                    {!membershipPackagesQuery.isPending && !membershipPackagesQuery.error && (
                      <>
                        <p className="mb-3 text-[10px] text-obc-muted">
                          {(membershipPackagesQuery.data?.data ?? []).length} paket diterima server · {availableAdditionalPackages.length} paket sesuai dengan paket utama.
                        </p>
                        {availableAdditionalPackages.length > 0 ? (
                          <div className="grid max-h-105 gap-3 overflow-y-auto sm:grid-cols-2">
                            {availableAdditionalPackages.map((pkg) => {
                              const selected = additionalMembershipPackages.some((item) => item.id === pkg.id);
                              return (
                                <button
                                  key={pkg.id}
                                  type="button"
                                  aria-pressed={selected}
                                  onClick={() => setAdditionalMembershipPackages((current) => selected ? current.filter((item) => item.id !== pkg.id) : [...current, pkg])}
                                  className={`rounded-xl border p-4 text-left transition-colors ${selected ? "border-obc-green bg-[#F3F8E8] ring-1 ring-obc-green" : "border-obc-border bg-white hover:border-obc-green"}`}
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <span className="text-[13px] font-bold text-obc-charcoal">{pkg.name}</span>
                                    {selected && <span className="shrink-0 rounded-full bg-obc-green px-2 py-0.5 text-[9px] font-bold text-white">Dipilih</span>}
                                  </div>
                                  {pkg.description && <p className="mt-2 line-clamp-2 text-[10px] leading-4 text-obc-muted">{pkg.description}</p>}
                                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[10px]">
                                    <div><dt className="text-obc-muted">Hari</dt><dd className="mt-0.5 font-semibold text-obc-charcoal">{pkg.dayOption === "weekend" ? "Weekend" : pkg.dayOption === "weekday" ? "Weekday" : "Tidak dipilih"}</dd></div>
                                    <div><dt className="text-obc-muted">Jam</dt><dd className="mt-0.5 font-semibold text-obc-charcoal">{pkg.startTime && pkg.endTime ? `${pkg.startTime}–${pkg.endTime}` : "Tidak ditentukan"}</dd></div>
                                    <div><dt className="text-obc-muted">Lapangan</dt><dd className="mt-0.5 font-semibold text-obc-charcoal">{pkg.resource?.name ?? "Semua lapangan"}</dd></div>
                                    <div><dt className="text-obc-muted">Durasi</dt><dd className="mt-0.5 font-semibold text-obc-charcoal">{pkg.durationMinutes} menit</dd></div>
                                  </dl>
                                  <p className="mt-3 border-t border-obc-border pt-3 text-[13px] font-bold text-obc-green">Rp {pkg.packagePrice.toLocaleString("id-ID")}</p>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="rounded-lg border border-dashed border-obc-border py-5 text-center text-[11px] text-obc-muted">
                            Tidak ada paket tambahan yang sesuai dengan paket utama.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                )}
              </section>
            </div>
          )}
          {activeStep === 2 && !initialMembership && (
            <InvoiceBookingStep view="selection" {...bookingStepProps} />
          )}
          {activeStep === 3 && (
            <PaymentMethod value={paymentMethod} onChange={setPaymentMethod} />
          )}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                if (initialMembership && activeStep === 2 && activeMembershipSession > 0) {
                  setActiveMembershipSession((current) => current - 1)
                  return
                }
                moveToStep(activeStep - 1)
              }}
              disabled={activeStep === 1}
              className="h-10 rounded-lg border border-obc-border px-4 text-[13px] font-medium text-obc-charcoal transition-colors hover:bg-obc-ivory disabled:invisible"
            >
              Kembali
            </button>
            {activeStep < visibleFormSteps.length ? (
              <button
                type="button"
                onClick={() => {
                  if (initialMembership && activeStep === 2) {
                    const activeSession = membershipSessions[activeMembershipSession]
                    if (!activeSession?.bookingDate || !activeSession.startTime || !activeSession.endTime) {
                      toast.error(`Lengkapi tanggal dan jam untuk sesi ${activeMembershipSession + 1}.`)
                      return
                    }
                    if (activeMembershipSession < membershipSessions.length - 1) {
                      setActiveMembershipSession((current) => current + 1)
                      return
                    }
                  }
                  moveToStep(activeStep + 1)
                }}
                className="h-10 rounded-lg bg-obc-green px-5 text-[13px] font-semibold text-white transition-colors hover:bg-obc-green-hover"
              >
                Lanjutkan
              </button>
            ) : (
              <p className="text-[12px] text-obc-muted">
                Periksa ringkasan sebelum menyimpan.
              </p>
            )}
          </div>
        </div>
        {showBookingCalendar && (
          <InvoiceBookingStep view="calendar" {...bookingStepProps} />
        )}
        {initialMembership && activeStep === 1 && (
          <aside className="h-fit rounded-xl border border-obc-border bg-white p-5 shadow-[0_2px_12px_rgba(31,51,32,0.04)] lg:sticky lg:top-5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-obc-green">Paket membership dipilih</p>
            <h3 className="mt-1 font-heading text-[18px] font-bold text-obc-charcoal">{initialMembership.package.name}</h3>
            {initialMembership.package.description && (
              <p className="mt-2 text-[11px] leading-5 text-obc-muted">{initialMembership.package.description}</p>
            )}
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-obc-border pt-4 text-[12px]">
              <div>
                <dt className="text-obc-muted">Olahraga</dt>
                <dd className="mt-1 font-semibold capitalize text-obc-charcoal">{initialMembership.package.sportType}</dd>
              </div>
              <div>
                <dt className="text-obc-muted">Lapangan</dt>
                <dd className="mt-1 font-semibold text-obc-charcoal">{initialMembership.package.resource?.name ?? "Semua lapangan"}</dd>
              </div>
              <div>
                <dt className="text-obc-muted">Hari</dt>
                <dd className="mt-1 font-semibold text-obc-charcoal">
                  {initialMembership.package.dayOption === "weekend" ? "Weekend" : initialMembership.package.dayOption === "weekday" ? "Weekday" : "Tidak dipilih"}
                </dd>
              </div>
              <div>
                <dt className="text-obc-muted">Peralatan</dt>
                <dd className="mt-1 font-semibold text-obc-charcoal">
                  {initialMembership.package.equipmentOption === "with_equipment" ? "Dengan alat" : initialMembership.package.equipmentOption === "without_equipment" ? "Tanpa alat" : "Tidak dipilih"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-obc-muted">Jam bermain</dt>
                <dd className="mt-1 font-semibold text-obc-charcoal">
                  {initialMembership.package.startTime && initialMembership.package.endTime
                    ? `${initialMembership.package.startTime} – ${initialMembership.package.endTime}`
                    : "Tidak ditentukan"}
                </dd>
              </div>
              <div><dt className="text-obc-muted">Sesi</dt><dd className="mt-1 font-semibold text-obc-charcoal">{initialMembership.package.totalSessions} sesi</dd></div>
              <div><dt className="text-obc-muted">Masa berlaku</dt><dd className="mt-1 font-semibold text-obc-charcoal">{initialMembership.package.validityDays} hari</dd></div>
              <div className="col-span-2 flex items-center justify-between border-t border-obc-border pt-3"><dt className="text-obc-muted">Harga member</dt><dd className="font-heading text-[16px] font-bold text-obc-green">Rp {initialMembership.package.memberPrice.toLocaleString("id-ID")}</dd></div>
            </dl>
          </aside>
        )}
        {initialMembership && activeStep === 2 && (
          <aside key={`membership-calendar-${activeMembershipSession}`} className="h-fit lg:sticky lg:top-5">
            <section className="overflow-hidden rounded-xl border border-obc-border bg-white">
              <div className="border-b border-obc-border bg-[#FDFCF7] px-4 py-3">
                <p className="text-[11px] font-semibold text-obc-charcoal">Kalender Sesi {activeMembershipSession + 1}</p>
                <p className="mt-0.5 text-[10px] text-obc-muted">Pilih tanggal pada kalender.</p>
              </div>
              <BookingCalendar
                selectedDate={membershipSessions[activeMembershipSession]?.bookingDate ?? ""}
                onDateChange={(date) => {
                  const now = new Date()
                  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
                  if (date < todayKey) {
                    toast.error("Tanggal yang dipilih tidak boleh sebelum hari ini.")
                    return
                  }
                  const dayOfWeek = new Date(`${date}T00:00:00`).getDay()
                  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
                  if (initialMembership.package.dayOption === "weekday" && isWeekend) {
                    toast.error("Paket ini hanya dapat dijadwalkan pada weekday.")
                    return
                  }
                  if (initialMembership.package.dayOption === "weekend" && !isWeekend) {
                    toast.error("Paket ini hanya dapat dijadwalkan pada weekend.")
                    return
                  }
                  const windowStart = membershipWindowStart || date
                  const expiry = new Date(`${windowStart}T00:00:00`)
                  expiry.setDate(expiry.getDate() + initialMembership.package.validityDays)
                  const expiryKey = `${expiry.getFullYear()}-${String(expiry.getMonth() + 1).padStart(2, "0")}-${String(expiry.getDate()).padStart(2, "0")}`
                  if (date < windowStart || date > expiryKey) {
                    toast.error(`Tanggal sesi harus berada dalam masa aktif paket hingga ${expiryKey}.`)
                    return
                  }
                  if (!membershipWindowStart) setMembershipWindowStart(date)
                  setMembershipSessions((current) => current.map((session, index) => index === activeMembershipSession ? { ...session, bookingDate: date, startTime: "", endTime: "" } : session))
                }}
                visibleMonth={membershipCalendarMonth}
                onVisibleMonthChange={setMembershipCalendarMonth}
                minDate={membershipRangeStart}
                maxDate={isFirstMembershipSession ? undefined : membershipRangeExpiry}
                disabledWeekdays={membershipDisabledWeekdays}
                showAvailabilityLegend={false}
                showClearAction={false}
              />
            </section>
          </aside>
        )}
        {activeStep === 3 && (
          <InvoiceSummary
            invoiceNumber={invoiceNumber}
            invoiceBooking={null}
            selectedFacilityName={selectedFacility?.name ?? null}
            issueDate={issueDate}
            formatBookingDate={formatBookingDate}
            startTime={startTime}
            endTime={endTime}
            items={items}
            discountAmount={discountAmount}
            serviceFee={serviceFee}
            amount={amount}
            paymentMethod={paymentMethod}
            saving={saving}
            invoiceExists={false}
            canSubmit={initialMembership
              ? Boolean(
                  resourceId
                  && paymentMethod
                  && amount > 0
                  && membershipSessions.length === initialMembership.package.totalSessions
                  && membershipSessions.every((session) => session.bookingDate && session.startTime && session.endTime),
                )
              : Boolean(resourceId && issueDate && startTime && endTime && paymentMethod)}
            onClose={onClose}
            membershipBasePackage={initialMembership?.package ?? null}
            membershipAdditionalPackages={additionalMembershipPackages}
            membershipSessions={initialMembership ? membershipSessions : []}
          />
        )}
      </form>
    </div>
  );
}
