import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, Users } from "lucide-react";
import DashboardPageLayout from "../../../components/layouts/DashboardPageLayout";
import { sportService, type MembershipPackage } from "../../../services/sport/SportService";
import InvoiceMembershipTable from "../../../sport/membership/Table";

interface ManagementMembershipProps {
  active: boolean;
  preload: boolean;
  chooserOpen: boolean;
  createType: "booking" | "membership" | null;
  onTypeChange: (type: "booking" | "membership") => void;
  onCloseChooser: () => void;
  onContinueBooking: () => void;
  onContinueMembership: () => void;
  onBack: () => void;
  onSelect: (membershipPackage: MembershipPackage) => void;
}

export default function ManagementMembership({
  active,
  preload,
  chooserOpen,
  createType,
  onTypeChange,
  onCloseChooser,
  onContinueBooking,
  onContinueMembership,
  onBack,
  onSelect,
}: ManagementMembershipProps) {
  const packagesQuery = useQuery({
    queryKey: ["invoice-create-membership-packages"],
    queryFn: () => sportService.getMembershipPackages({ page: 1, limit: 100, status: "active" }),
    enabled: active || preload,
    staleTime: 30_000,
  });

  return (
    <>
      {active && (
        <DashboardPageLayout
          breadcrumb="Invoice"
          title="Pilih paket membership"
          description="Pilih paket untuk melanjutkan pembuatan invoice membership."
        >
          <div className="mb-4">
            <button type="button" onClick={onBack} className="inline-flex h-9 items-center gap-2 rounded-lg border border-obc-border bg-white px-3 text-[12px] font-medium text-obc-charcoal hover:bg-obc-ivory">
              <ArrowLeft size={15} /> Kembali ke invoice
            </button>
          </div>
          <section className="overflow-hidden rounded-xl border border-obc-border bg-white">
            {packagesQuery.isPending ? (
              <p className="py-16 text-center text-[12px] text-obc-muted">Memuat paket membership...</p>
            ) : packagesQuery.error ? (
              <p className="py-16 text-center text-[12px] text-obc-red">Paket membership gagal dimuat.</p>
            ) : (
              <InvoiceMembershipTable
                packages={packagesQuery.data?.data ?? []}
                loading={false}
                selectionOnly
                onSelect={onSelect}
                onStatusChange={() => undefined}
                onEdit={() => undefined}
                onDelete={() => undefined}
              />
            )}
          </section>
        </DashboardPageLayout>
      )}
      {chooserOpen && (
        <div
          className="fixed inset-0 z-80 grid place-items-center bg-black/35 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onCloseChooser();
          }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="create-invoice-title" className="max-h-[88vh] w-[calc(100%-1rem)] max-w-6xl overflow-y-auto rounded-xl border border-obc-border bg-white shadow-[0_20px_60px_rgba(31,51,32,0.22)]">
            <div className="flex items-start justify-between gap-4 border-b border-obc-border px-5 py-4">
              <div>
                <h2 id="create-invoice-title" className="font-heading text-[18px] font-bold text-obc-charcoal">Buat invoice baru</h2>
                <p className="mt-1 text-[12px] text-obc-muted">Pilih jenis invoice yang akan dibuat.</p>
              </div>
              <button type="button" onClick={onCloseChooser} className="grid size-8 place-items-center rounded-lg text-obc-muted hover:bg-obc-ivory hover:text-obc-charcoal" aria-label="Tutup">×</button>
            </div>
            <div className="p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => onTypeChange("booking")} className={`rounded-xl border p-4 text-left transition-colors ${createType === "booking" ? "border-obc-green bg-[#F3F8E8] ring-1 ring-obc-green" : "border-obc-border hover:border-obc-green"}`}>
                  <span className="grid size-10 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green"><CalendarDays size={19} /></span>
                  <span className="mt-3 block text-[14px] font-bold text-obc-charcoal">Invoice booking</span>
                  <span className="mt-1 block text-[11px] leading-5 text-obc-muted">Untuk satu jadwal lapangan, lapangan biliar, atau fasilitas lainnya.</span>
                </button>
                <button type="button" onClick={() => onTypeChange("membership")} className={`rounded-xl border p-4 text-left transition-colors ${createType === "membership" ? "border-obc-green bg-[#F3F8E8] ring-1 ring-obc-green" : "border-obc-border hover:border-obc-green"}`}>
                  <span className="grid size-10 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green"><Users size={19} /></span>
                  <span className="mt-3 block text-[14px] font-bold text-obc-charcoal">Invoice membership</span>
                  <span className="mt-1 block text-[11px] leading-5 text-obc-muted">Untuk paket keanggotaan beserta seluruh sesi yang dijadwalkan.</span>
                </button>
              </div>
              <div className="mt-5 flex justify-end gap-2 border-t border-obc-border pt-4">
                <button type="button" onClick={onCloseChooser} className="h-10 rounded-lg border border-obc-border px-4 text-[13px] font-medium text-obc-charcoal hover:bg-obc-ivory">Batal</button>
                {createType === "booking" && <button type="button" onClick={onContinueBooking} className="h-10 rounded-lg bg-obc-green px-4 text-[13px] font-semibold text-white hover:bg-obc-green-hover">Lanjut booking</button>}
                {createType === "membership" && <button type="button" onClick={onContinueMembership} className="h-10 rounded-lg bg-obc-green px-4 text-[13px] font-semibold text-white hover:bg-obc-green-hover">Lanjut pilih paket</button>}
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
