import { lazy, Suspense } from "react";
import {
  BriefcaseBusiness,
  Building2,
  Clock3,
  FileImage,
  FileText,
  Image,
  LayoutDashboard,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { formatCompactIdr as compactRupiah } from "../../../utils/formatters";
import type {
  ComproDashboardSummary,
  DashboardSummary,
} from "../services/admin/DashboardService";

const DashboardCharts = lazy(() => import("./DashboardCharts"));

type Props = {
  summary: DashboardSummary | null;
  comproSummary: ComproDashboardSummary | null;
  mediaCount: number | null;
  customerCount: number | null;
  activeStaffCount: number | null;
  activeBusinessUnitCount: number | null;
  showAdminMetrics: boolean;
  chartsReady: boolean;
  loading: boolean;
};

const cardClass =
  "rounded-2xl border border-obc-border bg-white shadow-[0_1px_2px_rgba(52,49,51,0.04)]";

function IconTile({ icon: Icon, bg, fg, size = 44 }: { icon: LucideIcon; bg: string; fg: string; size?: number }) {
  return (
    <div className="grid shrink-0 place-items-center rounded-xl" style={{ width: size, height: size, background: bg, color: fg }}>
      <Icon size={size * 0.45} strokeWidth={1.9} />
    </div>
  );
}

function StatCard({ icon, bg, fg, label, value, note }: { icon: LucideIcon; bg: string; fg: string; label: string; value: string; note: string }) {
  return (
    <div className={`${cardClass} p-4 sm:p-5`}>
      <IconTile icon={icon} bg={bg} fg={fg} />
      <p className="mt-4 font-heading text-[12px] font-semibold uppercase tracking-wide text-obc-charcoal">{label}</p>
      <p className="mt-1 font-heading text-[24px] font-bold leading-tight text-obc-charcoal sm:text-[28px]">{value}</p>
      <p className="mt-0.5 font-body text-[12px] text-obc-muted">{note}</p>
    </div>
  );
}

function MiniCard({ icon, bg, fg, label, value, note, valueClass }: { icon: LucideIcon; bg: string; fg: string; label: string; value: string; note: string; valueClass?: string }) {
  return (
    <div className={`${cardClass} flex min-w-0 items-center gap-4 p-4 sm:p-5`}>
      <IconTile icon={icon} bg={bg} fg={fg} size={48} />
      <div className="min-w-0">
        <p className="font-body text-[12px] text-obc-muted">{label}</p>
        <p className={`truncate font-heading text-[22px] font-bold leading-tight ${valueClass ?? "text-obc-charcoal"}`}>{value}</p>
        <p className="truncate font-body text-[11px] text-obc-muted">{note}</p>
      </div>
    </div>
  );
}

function ChartsFallback() {
  return (
    <>
      <div aria-hidden="true" className="mt-4 min-h-[390px] rounded-2xl border border-obc-border bg-white sm:min-h-[430px]" />
      <div aria-hidden="true" className="mt-4 min-h-[270px] rounded-2xl border border-obc-border bg-white" />
    </>
  );
}

export default function DashboardOverviewLite({
  summary,
  comproSummary,
  mediaCount,
  customerCount,
  activeStaffCount,
  activeBusinessUnitCount,
  showAdminMetrics,
  chartsReady,
  loading,
}: Props) {
  const sportDistribution = summary?.sportDistribution ?? [];
  const revenueMonths = summary?.kpi.revenueTrend ?? comproSummary?.kpi.invoiceRevenueTrend ?? [];
  const revenueChartData = revenueMonths.map(({ month }) => ({
    month,
    sportRevenue: summary?.kpi.revenueTrend.find((item) => item.month === month)?.revenue,
    invoiceRevenue: comproSummary?.kpi.invoiceRevenueTrend.find((item) => item.month === month)?.revenue,
  }));
  const websiteItems = [
    { label: "Media", value: mediaCount ?? undefined, icon: Image },
    { label: "Customer terdaftar", value: customerCount ?? undefined, icon: BriefcaseBusiness },
    { label: "Portfolio", value: comproSummary?.kpi.totalPortfolios, icon: FileImage },
    ...(showAdminMetrics ? [
      { label: "Staff aktif", value: activeStaffCount ?? undefined, icon: Users },
      { label: "Unit bisnis aktif", value: activeBusinessUnitCount ?? undefined, icon: Building2 },
    ] : []),
  ];

  return (
    <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wallet} bg="#E7F5D0" fg="#0A730A" label="Pendapatan olahraga" value={compactRupiah(summary?.kpi.totalRevenue)} note="Akumulasi booking terbayar" />
        <StatCard icon={LayoutDashboard} bg="#EBEEDC" fg="#404F14" label="Total booking" value={summary?.kpi.totalBookings.toLocaleString("id-ID") ?? "—"} note="Seluruh booking tercatat" />
        <StatCard icon={BriefcaseBusiness} bg="#FBF0D3" fg="#8A6100" label="Customer aktif" value={summary?.kpi.activeCustomers.toLocaleString("id-ID") ?? "—"} note="Status aktif" />
        <StatCard icon={FileImage} bg="#F0F0D4" fg="#1F3320" label="Lapangan aktif" value={summary?.kpi.totalResources.toLocaleString("id-ID") ?? "—"} note="Lapangan tersedia" />
      </section>

      <section className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MiniCard icon={LayoutDashboard} bg="#E7F5D0" fg="#0A730A" label="Booking bulan ini" value={summary?.kpi.monthBookings.toLocaleString("id-ID") ?? "—"} note="Berdasarkan waktu pembuatan" />
        <MiniCard icon={FileText} bg="#FBF0D3" fg="#8A6100" label="Invoice terbayar" value={compactRupiah(comproSummary?.kpi.paidInvoiceAmount)} note={`${comproSummary?.kpi.totalInvoices.toLocaleString("id-ID") ?? "—"} invoice tercatat`} />
        <MiniCard icon={Clock3} bg="#EBEEDC" fg="#404F14" label="Invoice tertunda" value={compactRupiah(comproSummary?.kpi.pendingInvoiceAmount)} note="Tagihan yang belum lunas" valueClass="text-obc-green" />
      </section>

      {chartsReady ? (
        <Suspense fallback={<ChartsFallback />}>
          <DashboardCharts
            revenueChartData={revenueChartData}
            sportDistribution={sportDistribution}
            summary={summary}
            comproSummary={comproSummary}
            websiteItems={websiteItems}
            loading={loading}
          />
        </Suspense>
      ) : (
        <ChartsFallback />
      )}
    </>
  );
}
