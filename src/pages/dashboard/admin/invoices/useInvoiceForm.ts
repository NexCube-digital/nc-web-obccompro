import { useEffect, useState } from "react";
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
import useInvoiceSubmission, { generateInvoiceNumber } from "../../components/hooks/useInvoiceSubmission";
import useInvoiceBookingSchedule from "../../components/hooks/useInvoiceBookingSchedule";
import { formatBookingDate } from "../../../../utils/formatters";
import type { BookingInvoiceDraft, MembershipInvoiceDraft } from "./Form";
import { isMembershipTimeRangeAvailable } from "./membership/MembershipScheduleSection";
import useInvoiceMembership from "./useInvoiceMembership";

const EMPTY_CUSTOMERS: CustomerRecord[] = [];
const EMPTY_FACILITIES: CourtResource[] = [];

interface UseInvoiceFormProps {
  initialBooking?: BookingInvoiceDraft | null;
  initialMembership?: MembershipInvoiceDraft | null;
  onClose: () => void;
  onSaved: (invoice: Invoice) => void;
}

export default function useInvoiceForm({
  initialBooking,
  initialMembership,
  onClose,
  onSaved,
}: UseInvoiceFormProps) {
  const [activeStep, setActiveStep] = useState(1);
  const [membershipSessions, setMembershipSessions] = useState(initialMembership?.sessions ?? []);
  const [invoiceNumber, setInvoiceNumber] = useState(generateInvoiceNumber());
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [manualClientDraft, setManualClientDraft] = useState({ clientName: "", clientEmail: "", phone: "" });
  const [amount, setAmount] = useState(initialMembership?.package.memberPrice ?? 0);
  const [paymentMethod, setPaymentMethod] = useState<InvoicePaymentMethod | "">("");
  const [serviceFee, setServiceFee] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [items, setItems] = useState<PriceBreakdownItem[]>([]);
  const [contactId, setContactId] = useState("");
  const [clientMode, setClientMode] = useState<"manual" | "registered">("manual");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const initialIssueDate = initialBooking?.bookingDate ?? "";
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
  const customers = customersQuery.data?.items ?? EMPTY_CUSTOMERS;
  const facilities = choicesQuery.data ?? EMPTY_FACILITIES;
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
  const membership = useInvoiceMembership({
    initialMembership,
    facilities,
    facilitiesLoaded,
    resourceId,
    selectedSportType,
    chooseFacility,
    sessions: membershipSessions,
    setSessions: setMembershipSessions,
    paymentMethod,
    setAmount,
    setServiceFee,
  });
  const selectedRegisteredCustomer =
    customers.find((customer) => customer.id === selectedCustomerId) ?? null;

  useEffect(() => {
    if (choicesQuery.error) {
      toast.error(choicesQuery.error instanceof Error ? choicesQuery.error.message : "Data pilihan gagal dimuat.");
    }
  }, [choicesQuery.error]);

  useEffect(() => {
    if (customersQuery.error) {
      toast.error(customersQuery.error instanceof Error ? customersQuery.error.message : "Daftar pelanggan gagal dimuat.");
    }
  }, [customersQuery.error]);

  const formSteps = [
    { id: 1, title: "Data klien", subtitle: "Penerima tagihan" },
    { id: 2, title: "Detail booking", subtitle: "Lapangan dan jadwal" },
    { id: 3, title: "Informasi pembayaran", subtitle: "Metode dan ketentuan" },
  ];
  const validateStep = (step: number) => {
    if (step === 1) {
      if (clientMode === "registered" && !selectedCustomerId) {
        toast.error("Pilih pelanggan terdaftar terlebih dahulu.");
        return false;
      }
      const phoneIsValid = clientMode === "registered"
        ? !phone || /^(?:08[1-9]\d{7,10}|628[1-9]\d{7,10})$/.test(phone)
        : /^(?:08[1-9]\d{7,10}|628[1-9]\d{7,10})$/.test(phone);
      if (!clientName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim()) || !phoneIsValid) {
        toast.error("Lengkapi nama, email yang valid, dan nomor telepon Indonesia yang valid.");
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
        if (membership.availabilityLoading || membership.availabilityError) {
          toast.error("Tunggu hingga ketersediaan seluruh sesi berhasil diperiksa.");
          return false;
        }
        const unavailableSession = membershipSessions.find((session) =>
          !isMembershipTimeRangeAvailable(
            session.startTime,
            (initialMembership.package.sportType ?? selectedSportType) === "sepakbola" ? 120 : 60,
            membership.availabilityByDate.get(session.bookingDate),
          ),
        );
        if (unavailableSession) {
          toast.error("Salah satu jadwal sesi sudah terisi. Pilih tanggal awal atau jam lain.");
          return false;
        }
        const toMinutes = (time: string) => {
          const [hour, minute] = time.split(":").map(Number);
          return hour * 60 + minute;
        };
        for (let first = 0; first < membershipSessions.length; first += 1) {
          const session = membershipSessions[first];
          if (toMinutes(session.endTime) <= toMinutes(session.startTime)) {
            toast.error(`Sesi ${first + 1} memiliki jam selesai yang tidak valid.`);
            return false;
          }
          for (let second = first + 1; second < membershipSessions.length; second += 1) {
            const other = membershipSessions[second];
            if (session.bookingDate === other.bookingDate && toMinutes(session.startTime) < toMinutes(other.endTime) && toMinutes(other.startTime) < toMinutes(session.endTime)) {
              toast.error(`Sesi ${first + 1} dan ${second + 1} bentrok pada tanggal yang sama.`);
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
        toast.error("Rentang waktu ini tidak lagi tersedia. Silakan pilih slot lain.");
        return false;
      }
    }
    if (step === 3) {
      if (!paymentMethod) {
        toast.error("Pilih metode pembayaran terlebih dahulu.");
        return false;
      }
      if (initialMembership && !membership.serviceFeeReady) {
        toast.error("Tunggu hingga biaya layanan membership berhasil dihitung.");
        return false;
      }
      if (!Number.isInteger(amount) || amount <= 0) {
        toast.error("Nominal invoice harus lebih dari 0.");
        return false;
      }
    }
    return true;
  };
  const visibleFormSteps = formSteps;
  const moveToStep = (nextStep: number) => {
    if (nextStep > activeStep) {
      for (let step = activeStep; step < nextStep && step < visibleFormSteps.length; step += 1) {
        if (!validateStep(step)) return;
      }
    }
    setActiveStep(nextStep);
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
    service: "",
    description: "",
    issueDate,
    dueDate: "",
    resourceId,
    startTime,
    endTime,
    selectedSportType,
    selectedFacilityName: selectedFacility?.name,
    paymentMethod,
    membershipSessions: initialMembership ? membershipSessions : undefined,
    membershipPackage: initialMembership ? {
      id: initialMembership.package.id,
      name: initialMembership.package.name,
      memberPrice: initialMembership.package.memberPrice,
      sportType: initialMembership.package.sportType,
      dayOption: initialMembership.package.dayOption,
      equipmentOption: initialMembership.package.equipmentOption,
      startTime: initialMembership.package.startTime,
      endTime: initialMembership.package.endTime,
      totalSessions: initialMembership.package.totalSessions,
      validityDays: initialMembership.package.validityDays,
    } : null,
    membershipAmount: initialMembership ? amount : undefined,
    onSaved,
  });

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

  const inputClass = "mt-1 h-11 w-full rounded-lg border border-obc-border bg-[#FDFCF7] px-3 text-[13px] text-obc-charcoal outline-none transition-colors focus:border-obc-green focus:bg-white focus:ring-2 focus:ring-[#CDF178]";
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
    onCalendarMonthChange: setBookingCalendarMonth,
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
  const membershipFormProps = initialMembership ? {
    membershipPackage: initialMembership.package,
    sessions: membershipSessions,
    compatibleFacilities: membership.compatibleFacilities,
    packageSports: membership.packageSports,
    resourceId,
    selectedSportType,
    selectedFacility,
    activeSession: 0,
    availabilityByDate: membership.availabilityByDate,
    availabilityLoading: membership.availabilityLoading,
    availabilityError: membership.availabilityError,
    calendarMonth: membership.calendarMonth,
    today,
    bookedDates: membership.bookedDates,
    unavailableDates: membership.unavailableDates,
    loadingCalendarDates: membership.calendarQuery.isPending,
    serviceFee,
    serviceFeeReady: membership.serviceFeeReady,
    amount,
    onChooseFacility: chooseFacility,
    onChooseSportType: chooseSportType,
    onSessionsChange: setMembershipSessions,
    onResetSchedule: () => setMembershipSessions(Array.from(
      { length: initialMembership.package.totalSessions },
      () => ({ bookingDate: "", startTime: "", endTime: "" }),
    )),
    onDateChange: (date: string) => membership.chooseStartDate(date, todayKey),
    onCalendarMonthChange: membership.setCalendarMonth,
    formatAmount: (value: number) => `Rp ${value.toLocaleString("id-ID")}`,
  } : null;
  const showBookingCalendar = activeStep === 2 && !initialMembership;
  const onContinue = () => {
    if (initialMembership && activeStep === 2) {
      const scheduleComplete = membershipSessions.length === initialMembership.package.totalSessions
        && membershipSessions.every((session) => session.bookingDate && session.startTime && session.endTime);
      if (!scheduleComplete) {
        toast.error("Lengkapi tanggal awal dan jam untuk jadwal membership.");
        return;
      }
    }
    moveToStep(activeStep + 1);
  };
  const clientDetailsProps = {
    clientMode,
    onClientModeChange: chooseClientMode,
    customers,
    customersLoading: customersQuery.isPending,
    selectedCustomerId,
    selectedRegisteredCustomer,
    onChooseContact: chooseContact,
    clientName,
    onClientNameChange: updateManualClientName,
    clientEmail,
    onClientEmailChange: updateManualClientEmail,
    phone,
    onPhoneChange: updateManualClientPhone,
    invoiceNumber,
    onInvoiceNumberChange: setInvoiceNumber,
    invoiceExists: false,
    inputClass,
  };
  const summaryProps = {
    invoiceNumber,
    invoiceBooking: null,
    selectedFacilityName: selectedFacility?.name ?? null,
    issueDate,
    formatBookingDate,
    startTime,
    endTime,
    items,
    discountAmount,
    serviceFee,
    serviceFeeReady: membership.serviceFeeReady,
    amount,
    paymentMethod,
    saving,
    invoiceExists: false,
    canSubmit: initialMembership
      ? Boolean(resourceId && paymentMethod && amount > 0
        && membership.serviceFeeReady
        && membershipSessions.length === initialMembership.package.totalSessions
        && membershipSessions.every((session) => session.bookingDate && session.startTime && session.endTime))
      : Boolean(resourceId && issueDate && startTime && endTime && paymentMethod),
    onClose,
    membershipBasePackage: initialMembership?.package ?? null,
    membershipSessions: initialMembership ? membershipSessions : [],
  };

  return {
    activeStep,
    visibleFormSteps,
    moveToStep,
    clientDetailsProps,
    bookingStepProps,
    membershipFormProps,
    showBookingCalendar,
    handleSubmit,
    paymentMethod,
    setPaymentMethod,
    onContinue,
    summaryProps,
  };
}