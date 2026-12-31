import { ArrowLeft, Receipt } from "lucide-react";
import FormGuidelines from "../../../../../components/ui/FormGuidelines";
import InvoiceBookingStep from "./BookingStep";
import InvoiceClientDetails from "./ClientDetails";
import InvoiceSummary from "./Summary";
import PaymentMethod from "../payment/PaymentMethod";
import MembershipForm from "../membership/MembershipForm";
import type useInvoiceForm from "../useInvoiceForm";
import type { InvoiceFormProps } from "../Form";

interface InvoiceFormViewProps {
  initialMembership: InvoiceFormProps["initialMembership"];
  onClose: InvoiceFormProps["onClose"];
  model: ReturnType<typeof useInvoiceForm>;
}

export default function InvoiceFormView({ initialMembership, onClose, model }: InvoiceFormViewProps) {
  const {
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
  } = model;

  return (
    <div className="mx-auto max-w-6xl pb-8">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-obc-border bg-white p-4 shadow-[0_1px_2px_rgba(52,49,51,0.04)] sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green">
            <Receipt size={20} />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-obc-green">Invoice / Baru</p>
            <h2 className="mt-1 font-heading text-[21px] font-bold text-obc-charcoal sm:text-[24px]">
              {initialMembership ? "Buat invoice membership" : "Buat invoice booking"}
            </h2>
            <p className="mt-0.5 text-[12px] text-obc-muted">Lengkapi detail klien dan jadwal lapangan.</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <FormGuidelines sections={[
            { title: "Data pelanggan", items: ["Gunakan nama dan kontak pelanggan yang benar; pastikan alamat email aktif.", "Pilih pelanggan terdaftar bila tersedia agar invoice terhubung ke akun yang tepat."] },
            { title: "Booking dan pembayaran", items: ["Pastikan lapangan, tanggal, jam, jenis olahraga, dan durasi sesuai reservasi.", "Periksa rincian harga, diskon, biaya layanan, serta metode pembayaran sebelum menyimpan.", "Invoice yang sudah tersimpan menjadi dokumen transaksi; koreksi seluruh data sebelum konfirmasi."] },
          ]} />
          <button type="button" onClick={onClose} className="inline-flex h-10 items-center gap-2 rounded-lg border border-obc-border px-3 text-[13px] font-medium text-obc-charcoal transition-colors hover:bg-obc-ivory">
            <ArrowLeft size={15} />Kembali
          </button>
        </div>
      </header>
      <form
        onSubmit={handleSubmit}
        className={`grid gap-5 ${((initialMembership && (activeStep === 1 || activeStep === 2)) || showBookingCalendar || activeStep === 3) ? "lg:grid-cols-[minmax(0,1fr)_340px]" : ""}`}
      >
        <div className="space-y-5">
          <div role="tablist" aria-label="Langkah pembuatan invoice" className="grid grid-cols-3 gap-1 rounded-xl border border-obc-border bg-white p-1.5">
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
                    <span className={`grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${active || complete ? "bg-obc-green text-white" : "bg-obc-ivory text-obc-muted"}`}>
                      {step.id}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[11px] font-semibold sm:text-[13px]">{step.title}</span>
                      <span className="hidden truncate text-[10px] text-obc-muted sm:block">{step.subtitle}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {activeStep === 1 && <InvoiceClientDetails {...clientDetailsProps} />}
          {membershipFormProps && <MembershipForm {...membershipFormProps} region="main" step={activeStep} />}
          {activeStep === 2 && !initialMembership && <InvoiceBookingStep view="selection" {...bookingStepProps} />}
          {activeStep === 3 && (
            <div className="space-y-4">
              <PaymentMethod value={paymentMethod} onChange={setPaymentMethod} />
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => moveToStep(activeStep - 1)}
              disabled={activeStep === 1}
              className="h-10 rounded-lg border border-obc-border px-4 text-[13px] font-medium text-obc-charcoal transition-colors hover:bg-obc-ivory disabled:invisible"
            >Kembali</button>
            {activeStep < visibleFormSteps.length ? (
              <button type="button" onClick={onContinue} className="h-10 rounded-lg bg-obc-green px-5 text-[13px] font-semibold text-white transition-colors hover:bg-obc-green-hover">
                Lanjutkan
              </button>
            ) : (
              <p className="text-[12px] text-obc-muted">Periksa ringkasan sebelum menyimpan.</p>
            )}
          </div>
        </div>
        {showBookingCalendar && <InvoiceBookingStep view="calendar" {...bookingStepProps} />}
        {membershipFormProps && <MembershipForm {...membershipFormProps} region="aside" step={activeStep} />}
        {activeStep === 3 && <InvoiceSummary {...summaryProps} />}
      </form>
    </div>
  );
}