import { startTransition, useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import {
  BadgeCheck,
  CircleDollarSign,
  Clock3,
  Plus,
  Receipt,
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
import { sportService } from "../../services/sport/SportService";
import { toast } from "sonner";
import InvoiceForm, { type BookingInvoiceDraft, type MembershipInvoiceDraft } from "./Form";
import InvoiceTable from "./Table";
import InvoiceDetailModal from "./DetailModal";
import InvoicePaymentModal from "./payment/PaymentModal";
import { formatIdr as rupiah } from "../../../../utils/formatters";
import ManagementMembership from "./membership/ManagementMembership";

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
  const [membershipPickerOpen, setMembershipPickerOpen] = useState(false);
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
    setCreateChooserOpen(true);
  };

  const closeCreateChooser = () => {
    setCreateChooserOpen(false);
    setCreateType(null);
  };

  const openBookingCreateForm = () => {
    closeCreateChooser();
    setBookingDraft(null);
    setMembershipDraft(null);
    setFormOpen(true);
  };

  const openMembershipPicker = () => {
    closeCreateChooser();
    setMembershipPickerOpen(true);
  };

  const openMembershipCreateForm = (packageToInvoice: MembershipInvoiceDraft["package"]) => {
    setMembershipPickerOpen(false);
    setBookingDraft(null);
    setMembershipDraft({
      package: packageToInvoice,
      sessions: Array.from({ length: packageToInvoice.totalSessions }, () => ({
        bookingDate: "",
        startTime: packageToInvoice.startTime ?? "",
        endTime: packageToInvoice.endTime ?? "",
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
        .getBookingsByInvoiceNumber(invoice.invoiceNumber)
        .then((bookings) => {
          const sessions = bookings
            .filter((booking) => booking.status !== "cancelled")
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

  if (membershipPickerOpen) {
    return (
      <ManagementMembership
        active
        preload={false}
        chooserOpen={false}
        createType={createType}
        onTypeChange={setCreateType}
        onCloseChooser={closeCreateChooser}
        onContinueBooking={openBookingCreateForm}
        onContinueMembership={openMembershipPicker}
        onBack={() => setMembershipPickerOpen(false)}
        onSelect={openMembershipCreateForm}
      />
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
      <ManagementMembership
        active={false}
        preload={createChooserOpen}
        chooserOpen={createChooserOpen}
        createType={createType}
        onTypeChange={setCreateType}
        onCloseChooser={closeCreateChooser}
        onContinueBooking={openBookingCreateForm}
        onContinueMembership={openMembershipPicker}
        onBack={() => setMembershipPickerOpen(false)}
        onSelect={openMembershipCreateForm}
      />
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
