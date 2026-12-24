import { startTransition, useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import {
  BadgeCheck,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  Plus,
  Receipt,
  Users,
} from "lucide-react";
import DashboardPageLayout from "../../components/layouts/DashboardPageLayout";
import DeleteModal from "../../components/ui/DeleteModal";
import { getDeleteSuccessMessage } from "../../../../services/api";
import {
  invoiceService,
  type Invoice,
  type InvoiceBookingDetails,
  type InvoiceStatus,
} from "../../services/admin/invoiceService";
import { sportService, type MembershipPackage, type SportType } from "../../services/sport/SportService";
import { toast } from "sonner";
import InvoiceForm, { type BookingInvoiceDraft, type MembershipInvoiceDraft } from "./Form";
import InvoiceTable from "./Table";
import InvoiceDetailModal from "./DetailModal";
import InvoicePaymentModal from "./PaymentModal";
import { formatIdr as rupiah } from "../../../../utils/formatters";

const statuses: InvoiceStatus[] = [
  "draft",
  "sent",
  "paid",
  "overdue",
  "expired",
  "partial",
  "cancelled",
];

function isBookingInvoiceDraft(value: unknown): value is BookingInvoiceDraft {
  if (typeof value !== "object" || value === null) return false;
  const draft = value as Record<string, unknown>;
  return ["resourceId", "bookingDate", "startTime", "endTime", "sportType"]
    .every((key) => typeof draft[key] === "string");
}

function isBookingInvoiceDraftCurrent(draft: BookingInvoiceDraft): boolean {
  const bookingDate = new Date(`${draft.bookingDate}T00:00:00`);
  const today = new Date();
  if (Number.isNaN(bookingDate.getTime())) return false;

  bookingDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  if (bookingDate < today) return false;
  if (bookingDate > today) return true;

  const [hour, minute] = draft.startTime.split(":").map(Number);
  if (
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return false;
  }
  const startTimeMinutes = hour * 60 + minute;
  const now = new Date();
  const currentTimeMinutes = now.getHours() * 60 + now.getMinutes();
  return startTimeMinutes > currentTimeMinutes;
}

function Summary({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: typeof Receipt;
  tone: string;
}) {
  return (
    <div className="rounded-xl border border-obc-border bg-white p-4 transition-shadow hover:shadow-[0_3px_14px_rgba(52,49,51,0.06)]">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}
        >
          <Icon size={18} />
        </span>
        <div className="min-w-0">
          <p className="text-[12px] text-obc-muted">{label}</p>
          <p className="mt-0.5 truncate font-heading text-[18px] font-bold text-obc-charcoal sm:text-[20px]">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function InvoiceManagement() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const invoiceQuery = useQuery({
    queryKey: ["admin-invoices"],
    queryFn: () => invoiceService.getInvoiceList(),
    staleTime: 15_000,
  });
  const invoices = useMemo(() => invoiceQuery.data ?? [], [invoiceQuery.data]);
  const loading = invoiceQuery.isPending;
  const [formOpen, setFormOpen] = useState(false);
  const [createChooserOpen, setCreateChooserOpen] = useState(false);
  const [createType, setCreateType] = useState<"booking" | "membership" | null>(null);
  const [membershipSportFilter, setMembershipSportFilter] = useState<"all" | "all_sports" | SportType>("all");
  const [membershipDayFilter, setMembershipDayFilter] = useState<"all" | "weekday" | "weekend" | "no_preference">("all");
  const [membershipEquipmentFilter, setMembershipEquipmentFilter] = useState<"all" | "with_equipment" | "without_equipment" | "no_preference">("all");
  const [selectedMembershipPackage, setSelectedMembershipPackage] = useState<MembershipPackage | null>(null);
  const [bookingDraft, setBookingDraft] = useState<BookingInvoiceDraft | null>(null);
  const [membershipDraft, setMembershipDraft] = useState<MembershipInvoiceDraft | null>(null);
  const [detailInvoice, setDetailInvoice] = useState<Invoice | null>(null);
  const [detailBooking, setDetailBooking] =
    useState<InvoiceBookingDetails | null>(null);
  const [detailMembershipSessions, setDetailMembershipSessions] =
    useState<Array<{ bookingDate: string; startTime: string; endTime: string }>>([]);
  const [loadingDetailBooking, setLoadingDetailBooking] = useState(false);
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [paymentTerm, setPaymentTerm] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paidAt, setPaidAt] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [paying, setPaying] = useState(false);
  const [deletingInvoice, setDeletingInvoice] = useState<Invoice | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const closeDeleteModal = useCallback(() => setDeletingInvoice(null), []);

  const membershipPackagesQuery = useQuery({
    queryKey: ["invoice-create-membership-packages"],
    queryFn: () => sportService.getMembershipPackages({ page: 1, limit: 100, status: "active" }),
    enabled: createChooserOpen,
    staleTime: 30_000,
  });

  const membershipPackages = membershipPackagesQuery.data?.data ?? [];
  const membershipSports = useMemo(
    () => Array.from(new Set(membershipPackages.map((item) => item.sportType).filter((sport): sport is SportType => Boolean(sport)))),
    [membershipPackages],
  );
  const filteredMembershipPackages = useMemo(() => membershipPackages.filter((item) => {
    const sportMatches = membershipSportFilter === "all"
      || (membershipSportFilter === "all_sports" ? item.sportType === null : item.sportType === membershipSportFilter);
    const dayMatches = membershipDayFilter === "all" || item.dayOption === membershipDayFilter;
    const equipmentMatches = membershipEquipmentFilter === "all" || item.equipmentOption === membershipEquipmentFilter;
    return sportMatches && dayMatches && equipmentMatches;
  }), [membershipDayFilter, membershipEquipmentFilter, membershipPackages, membershipSportFilter]);

  useEffect(() => {
    if (invoiceQuery.error) {
      toast.error(
        invoiceQuery.error instanceof Error
          ? invoiceQuery.error.message
          : "Gagal memuat invoice.",
      );
    }
  }, [invoiceQuery.error]);

  useEffect(() => {
    const state = location.state as { bookingInvoiceDraft?: unknown; membershipInvoiceDraft?: unknown } | null;
    if (!state) return;

    if (isBookingInvoiceDraft(state.bookingInvoiceDraft)) {
      const draft = state.bookingInvoiceDraft;
      const draftIsCurrent = isBookingInvoiceDraftCurrent(draft);
      startTransition(() => {
        setBookingDraft(draftIsCurrent ? draft : null);
        setMembershipDraft(null);
        setFormOpen(true);
      });
      if (!draftIsCurrent) toast.info("Jadwal booking sebelumnya sudah tidak valid. Silakan pilih jadwal booking lagi.");
    } else if (typeof state.membershipInvoiceDraft === "object" && state.membershipInvoiceDraft !== null) {
      startTransition(() => {
        setBookingDraft(null);
        setMembershipDraft(state.membershipInvoiceDraft as MembershipInvoiceDraft);
        setFormOpen(true);
      });
    }
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  const counts = useMemo(
    () =>
      Object.fromEntries(
        statuses.map((status) => [
          status,
          invoices.filter((invoice) => invoice.status === status && invoice.booking?.status !== "cancelled").length,
        ]),
      ) as Record<InvoiceStatus, number>,
    [invoices],
  );
  const totalAmount = invoices.filter((invoice) =>
    invoice.booking?.status !== "cancelled" && !["cancelled", "expired"].includes(invoice.status),
  ).reduce(
    (total, invoice) => total + invoice.amount,
    0,
  );
  const paidCount = counts.paid;
  const followUpCount = counts.sent + counts.overdue + counts.partial;

  const openCreateChooser = () => {
    setCreateType(null);
    setMembershipSportFilter("all");
    setMembershipDayFilter("all");
    setMembershipEquipmentFilter("all");
    setSelectedMembershipPackage(null);
    setCreateChooserOpen(true);
  };

  const closeCreateChooser = () => {
    setCreateChooserOpen(false);
    setCreateType(null);
    setMembershipSportFilter("all");
    setMembershipDayFilter("all");
    setMembershipEquipmentFilter("all");
    setSelectedMembershipPackage(null);
  };

  const openBookingCreateForm = () => {
    closeCreateChooser();
    setBookingDraft(null);
    setMembershipDraft(null);
    setFormOpen(true);
  };

  const openMembershipCreateForm = () => {
    if (!selectedMembershipPackage) {
      toast.error("Pilih paket membership terlebih dahulu.");
      return;
    }
    closeCreateChooser();
    setBookingDraft(null);
    setMembershipDraft({
      package: selectedMembershipPackage,
      sessions: Array.from({ length: selectedMembershipPackage.totalSessions }, () => ({
        bookingDate: "",
        startTime: "",
        endTime: "",
      })),
    });
    setFormOpen(true);
  };

  const openInvoiceDetails = (invoice: Invoice) => {
    setDetailInvoice(invoice);
    setDetailBooking(null);
    setDetailMembershipSessions([]);

    const membershipText = [
      invoice.description ?? "",
      ...(invoice.priceBreakdown ?? []).map((item) => item.name),
    ].join(" ");
    if (/membership|paket\s+keanggotaan/i.test(membershipText) ||
      (invoice.priceBreakdown ?? []).some((item) => /-\s*\d+\s+sesi$/i.test(item.name))) {
      void sportService
        .getBookings({ page: 1, limit: 100 })
        .then(({ data }) => {
          const sessions = data
            .filter((item) => item.notes?.includes(invoice.invoiceNumber))
            .sort((a, b) =>
              `${a.bookingDate} ${a.startTime}`.localeCompare(`${b.bookingDate} ${b.startTime}`),
            )
            .map(({ bookingDate, startTime, endTime }) => ({ bookingDate, startTime, endTime }));
          setDetailMembershipSessions(sessions);
        })
        .catch(() => undefined);
    }

    if (!invoice.bookingId) return;

    setLoadingDetailBooking(true);
    invoiceService
      .getBookingDetails(invoice.bookingId)
      .then(setDetailBooking)
      .catch((error: unknown) =>
        toast.error(
          error instanceof Error
            ? error.message
            : "Detail booking invoice gagal dimuat.",
        ),
      )
      .finally(() => setLoadingDetailBooking(false));
  };

  const handleSaved = (saved: Invoice) => {
    queryClient.setQueryData<Invoice[]>(["admin-invoices"], (current = []) =>
      [saved, ...current],
    );
  };

  const deleteInvoice = (invoice: Invoice) => setDeletingInvoice(invoice);

  const confirmDeleteInvoice = async () => {
    if (!deletingInvoice) return;
    setDeleteLoading(true);
    try {
      await invoiceService.deleteInvoice(deletingInvoice.id);
      queryClient.setQueryData<Invoice[]>(["admin-invoices"], (current = []) =>
        current.filter((item) => item.id !== deletingInvoice.id),
      );
      setDeletingInvoice(null);
      toast.success(getDeleteSuccessMessage("Invoice"));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal menghapus invoice.",
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const openPayment = (invoice: Invoice) => {
    const unpaidTerm = invoice.terms.find((term) => !term.paidAt);
    setPayingInvoice(invoice);
    setPaymentTerm(unpaidTerm ? String(unpaidTerm.termNumber) : "");
    setPaymentMethod("");
    setPaidAt("");
    setPaymentNotes("");
  };

  const submitPayment = async () => {
    if (!payingInvoice || !paymentTerm) {
      toast.error("Pilih termin yang dibayarkan.");
      return;
    }
    setPaying(true);
    try {
      const updated = await invoiceService.payInvoiceTerm(payingInvoice.id, {
        termNumber: Number(paymentTerm),
        paymentMethod: paymentMethod || undefined,
        paidAt: paidAt || undefined,
        notes: paymentNotes || undefined,
      });
      queryClient.setQueryData<Invoice[]>(["admin-invoices"], (current = []) =>
        current.map((invoice) =>
          invoice.id === updated.id ? updated : invoice,
        ),
      );
      setPayingInvoice(null);
      toast.success("Pembayaran termin berhasil dicatat.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal mencatat pembayaran termin.",
      );
    } finally {
      setPaying(false);
    }
  };

  if (formOpen) {
    return (
      <DashboardPageLayout
        breadcrumb="Invoice"
        title="Manajemen invoice"
        description="Pantau tagihan, termin pembayaran, dan status invoice perusahaan."
      >
        <InvoiceForm
          initialBooking={bookingDraft}
          initialMembership={membershipDraft}
          onClose={() => {
            setFormOpen(false);
            setBookingDraft(null);
            setMembershipDraft(null);
          }}
          onSaved={handleSaved}
        />
      </DashboardPageLayout>
    );
  }

  return (
    <DashboardPageLayout
      breadcrumb="Invoice"
      title="Manajemen invoice"
      description="Pantau tagihan, termin pembayaran, dan status invoice perusahaan."
    >
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={openCreateChooser}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-obc-green px-4 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-obc-green-hover"
        >
          <Plus size={16} /> Buat invoice
        </button>
      </div>
      <section className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Summary
          label="Total invoice"
          value={invoices.length.toLocaleString("id-ID")}
          icon={Receipt}
          tone="bg-[#E7F5D0] text-obc-green"
        />
        <Summary
          label="Nilai invoice"
          value={rupiah(totalAmount)}
          icon={CircleDollarSign}
          tone="bg-[#CDF178] text-[#404F14]"
        />
        <Summary
          label="Invoice lunas"
          value={paidCount.toLocaleString("id-ID")}
          icon={BadgeCheck}
          tone="bg-[#E7F5D0] text-[#1F3320]"
        />
        <Summary
          label="Perlu ditindaklanjuti"
          value={followUpCount.toLocaleString("id-ID")}
          icon={Clock3}
          tone="bg-[#FBF0D3] text-[#8A6100]"
        />
      </section>

      <InvoiceTable
        invoices={invoices}
        loading={loading}
        onView={openInvoiceDetails}
        onRecordPayment={openPayment}
        onDelete={deleteInvoice}
      />
      {createChooserOpen && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/35 p-4" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeCreateChooser();
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="create-invoice-title" className="max-h-[88vh] w-[calc(100%-1rem)] max-w-6xl overflow-y-auto rounded-xl border border-obc-border bg-white shadow-[0_20px_60px_rgba(31,51,32,0.22)]">
            <div className="flex items-start justify-between gap-4 border-b border-obc-border px-5 py-4">
              <div>
                <h2 id="create-invoice-title" className="font-heading text-[18px] font-bold text-obc-charcoal">Buat invoice baru</h2>
                <p className="mt-1 text-[12px] text-obc-muted">Pilih jenis invoice yang akan dibuat.</p>
              </div>
              <button type="button" onClick={closeCreateChooser} className="grid size-8 place-items-center rounded-lg text-obc-muted hover:bg-obc-ivory hover:text-obc-charcoal" aria-label="Tutup">×</button>
            </div>

            <div className="p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreateType("booking");
                    setSelectedMembershipPackage(null);
                  }}
                  className={`rounded-xl border p-4 text-left transition-colors ${createType === "booking" ? "border-obc-green bg-[#F3F8E8] ring-1 ring-obc-green" : "border-obc-border hover:border-obc-green"}`}
                >
                  <span className="grid size-10 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green"><CalendarDays size={19} /></span>
                  <span className="mt-3 block text-[14px] font-bold text-obc-charcoal">Invoice booking</span>
                  <span className="mt-1 block text-[11px] leading-5 text-obc-muted">Untuk satu jadwal lapangan, lapangan biliar, atau fasilitas lainnya.</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreateType("membership")}
                  className={`rounded-xl border p-4 text-left transition-colors ${createType === "membership" ? "border-obc-green bg-[#F3F8E8] ring-1 ring-obc-green" : "border-obc-border hover:border-obc-green"}`}
                >
                  <span className="grid size-10 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green"><Users size={19} /></span>
                  <span className="mt-3 block text-[14px] font-bold text-obc-charcoal">Invoice membership</span>
                  <span className="mt-1 block text-[11px] leading-5 text-obc-muted">Untuk paket keanggotaan beserta seluruh sesi yang dijadwalkan.</span>
                </button>
              </div>

              {createType === "membership" && (
                <div className="mt-5 border-t border-obc-border pt-5">
                  <h3 className="text-[13px] font-bold text-obc-charcoal">Pilih paket membership</h3>
                  {membershipPackagesQuery.isPending && <p className="mt-3 text-[12px] text-obc-muted">Memuat paket aktif...</p>}
                  {membershipPackagesQuery.error && <p className="mt-3 text-[12px] text-obc-red">Paket membership gagal dimuat.</p>}
                  {!membershipPackagesQuery.isPending && !membershipPackagesQuery.error && (
                    <>
                      <div className="mt-3 grid gap-3 lg:grid-cols-3">
                        <section className="rounded-xl border border-obc-border bg-[#FDFCF7] p-3" aria-labelledby="membership-sport-filter-title">
                          <p id="membership-sport-filter-title" className="text-[11px] font-bold uppercase tracking-wide text-obc-muted">Olahraga</p>
                          <div className="mt-2 flex flex-wrap gap-2" role="tablist" aria-label="Filter jenis olahraga membership">
                            {(["all", ...(membershipPackages.some((item) => item.sportType === null) ? ["all_sports"] : []), ...membershipSports] as ("all" | "all_sports" | SportType)[]).map((sport) => (
                              <button
                                key={sport}
                                type="button"
                                role="tab"
                                aria-selected={membershipSportFilter === sport}
                                onClick={() => { setMembershipSportFilter(sport); setSelectedMembershipPackage(null); }}
                                className={`h-8 rounded-lg border px-3 text-[10px] font-semibold capitalize ${membershipSportFilter === sport ? "border-obc-green bg-obc-green text-white" : "border-obc-border bg-white text-obc-muted hover:border-obc-green hover:text-obc-charcoal"}`}
                              >
                                {sport === "all" ? "Semua olahraga" : sport === "all_sports" ? "Cakupan semua" : sport.replaceAll("_", " ")}
                              </button>
                            ))}
                          </div>
                        </section>
                        <section className="rounded-xl border border-obc-border bg-[#FDFCF7] p-3" aria-labelledby="membership-day-filter-title">
                          <p id="membership-day-filter-title" className="text-[11px] font-bold uppercase tracking-wide text-obc-muted">Hari</p>
                          <div className="mt-2 flex flex-wrap gap-2" role="tablist" aria-label="Filter hari membership">
                            {([["all", "Semua hari"], ["weekday", "Weekday"], ["weekend", "Weekend"], ["no_preference", "Tanpa preferensi"]] as const).map(([day, label]) => (
                              <button
                                key={day}
                                type="button"
                                role="tab"
                                aria-selected={membershipDayFilter === day}
                                onClick={() => { setMembershipDayFilter(day); setSelectedMembershipPackage(null); }}
                                className={`h-8 rounded-lg border px-3 text-[10px] font-semibold ${membershipDayFilter === day ? "border-obc-green bg-obc-green text-white" : "border-obc-border bg-white text-obc-muted hover:border-obc-green hover:text-obc-charcoal"}`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </section>
                        <section className="rounded-xl border border-obc-border bg-[#FDFCF7] p-3" aria-labelledby="membership-equipment-filter-title">
                          <p id="membership-equipment-filter-title" className="text-[11px] font-bold uppercase tracking-wide text-obc-muted">Peralatan</p>
                          <div className="mt-2 flex flex-wrap gap-2" role="tablist" aria-label="Filter peralatan membership">
                            {([["all", "Semua peralatan"], ["with_equipment", "Dengan alat"], ["without_equipment", "Tanpa alat"], ["no_preference", "Tanpa preferensi"]] as const).map(([equipment, label]) => (
                              <button
                                key={equipment}
                                type="button"
                                role="tab"
                                aria-selected={membershipEquipmentFilter === equipment}
                                onClick={() => { setMembershipEquipmentFilter(equipment); setSelectedMembershipPackage(null); }}
                                className={`h-8 rounded-lg border px-3 text-[10px] font-semibold ${membershipEquipmentFilter === equipment ? "border-obc-green bg-obc-green text-white" : "border-obc-border bg-white text-obc-muted hover:border-obc-green hover:text-obc-charcoal"}`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </section>
                      </div>
                      <div className="mt-3 grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2 xl:grid-cols-3">
                      {filteredMembershipPackages.map((membershipPackage) => (
                        <button
                          key={membershipPackage.id}
                          type="button"
                          onClick={() => setSelectedMembershipPackage(membershipPackage)}
                          className={`rounded-lg border p-3 text-left ${selectedMembershipPackage?.id === membershipPackage.id ? "border-obc-green bg-[#F3F8E8]" : "border-obc-border hover:border-obc-green"}`}
                        >
                          <span className="block text-[13px] font-bold text-obc-charcoal">{membershipPackage.name}</span>
                          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px]">
                            <div>
                              <dt className="text-obc-muted">Olahraga</dt>
                              <dd className="mt-0.5 font-semibold capitalize text-obc-charcoal">{membershipPackage.sportType ? membershipPackage.sportType.replaceAll("_", " ") : "Semua olahraga"}</dd>
                            </div>
                            <div>
                              <dt className="text-obc-muted">Hari</dt>
                              <dd className="mt-0.5 font-semibold text-obc-charcoal">{membershipPackage.dayOption === "weekday" ? "Weekday" : membershipPackage.dayOption === "weekend" ? "Weekend" : "Tanpa preferensi"}</dd>
                            </div>
                            <div>
                              <dt className="text-obc-muted">Lapangan</dt>
                              <dd className="mt-0.5 font-semibold text-obc-charcoal">{membershipPackage.resource?.name ?? "Semua lapangan"}</dd>
                            </div>
                            <div>
                              <dt className="text-obc-muted">Jam</dt>
                              <dd className="mt-0.5 font-semibold text-obc-charcoal">{membershipPackage.startTime && membershipPackage.endTime ? `${membershipPackage.startTime}–${membershipPackage.endTime}` : "Tidak ditentukan"}</dd>
                            </div>
                            <div>
                              <dt className="text-obc-muted">Peralatan</dt>
                              <dd className="mt-0.5 font-semibold text-obc-charcoal">{membershipPackage.equipmentOption === "with_equipment" ? "Dengan alat" : membershipPackage.equipmentOption === "without_equipment" ? "Tanpa alat" : "Tanpa preferensi"}</dd>
                            </div>
                            <div>
                              <dt className="text-obc-muted">Sesi</dt>
                              <dd className="mt-0.5 font-semibold text-obc-charcoal">{membershipPackage.totalSessions} sesi</dd>
                            </div>
                            <div>
                              <dt className="text-obc-muted">Masa berlaku</dt>
                              <dd className="mt-0.5 font-semibold text-obc-charcoal">{membershipPackage.validityDays} hari</dd>
                            </div>
                          </dl>
                          <span className="mt-2 block border-t border-obc-border pt-2 text-[12px] font-bold text-obc-green">Rp {membershipPackage.memberPrice.toLocaleString("id-ID")}</span>
                        </button>
                      ))}
                      {membershipPackages.length === 0 && <p className="col-span-2 rounded-lg border border-dashed border-obc-border py-5 text-center text-[12px] text-obc-muted">Tidak ada paket membership aktif.</p>}
                      {membershipPackages.length > 0 && filteredMembershipPackages.length === 0 && <p className="col-span-2 rounded-lg border border-dashed border-obc-border py-5 text-center text-[12px] text-obc-muted">Tidak ada paket yang cocok dengan filter.</p>}
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="mt-5 flex justify-end gap-2 border-t border-obc-border pt-4">
                <button type="button" onClick={closeCreateChooser} className="h-10 rounded-lg border border-obc-border px-4 text-[13px] font-medium text-obc-charcoal hover:bg-obc-ivory">Batal</button>
                {createType === "booking" ? (
                  <button type="button" onClick={openBookingCreateForm} className="h-10 rounded-lg bg-obc-green px-4 text-[13px] font-semibold text-white hover:bg-obc-green-hover">Lanjut booking</button>
                ) : createType === "membership" ? (
                  <button type="button" onClick={openMembershipCreateForm} disabled={!selectedMembershipPackage} className="h-10 rounded-lg bg-obc-green px-4 text-[13px] font-semibold text-white hover:bg-obc-green-hover disabled:cursor-not-allowed disabled:opacity-50">Lanjut membership</button>
                ) : null}
              </div>
            </div>
          </section>
        </div>
      )}
      <DeleteModal
        isOpen={Boolean(deletingInvoice)}
        title="Hapus invoice?"
        description="Invoice dipindahkan ke Sampah dan dapat dipulihkan admin selama 30 hari."
        itemName={deletingInvoice?.invoiceNumber}
        isLoading={deleteLoading}
        onClose={closeDeleteModal}
        onConfirm={confirmDeleteInvoice}
      />
      {detailInvoice && (
        <InvoiceDetailModal
          invoice={detailInvoice}
          booking={detailBooking}
          membershipSessions={detailMembershipSessions}
          loadingBooking={loadingDetailBooking}
          onClose={() => setDetailInvoice(null)}
        />
      )}
      <InvoicePaymentModal
        invoice={payingInvoice}
        paymentTerm={paymentTerm}
        paymentMethod={paymentMethod}
        paidAt={paidAt}
        notes={paymentNotes}
        saving={paying}
        onTermChange={setPaymentTerm}
        onMethodChange={setPaymentMethod}
        onPaidAtChange={setPaidAt}
        onNotesChange={setPaymentNotes}
        onClose={() => setPayingInvoice(null)}
        onSubmit={submitPayment}
      />
    </DashboardPageLayout>
  );
}
