import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Area,
  AreaChart,
  Cell,
  CartesianGrid,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { formatRupiah as rupiah } from "../../../utils/formatters";
import type {
  ComproDashboardSummary,
  DashboardSummary,
} from "../services/admin/DashboardService";

type RevenueChartDatum = {
  month: string;
  sportRevenue?: number;
  invoiceRevenue?: number;
};

type WebsiteItem = {
  label: string;
  value: number | undefined;
  icon: LucideIcon;
};

type Props = {
  revenueChartData: RevenueChartDatum[];
  sportDistribution: DashboardSummary["sportDistribution"];
  summary: DashboardSummary | null;
  comproSummary: ComproDashboardSummary | null;
  websiteItems: WebsiteItem[];
  loading: boolean;
};

const cardClass =
  "rounded-2xl border border-obc-border bg-white shadow-[0_1px_2px_rgba(52,49,51,0.04)]";
const chartColors = ["#004000", "#7FA52B", "#E0A526", "#BF0021", "#404F14"];

function CardTitle({ title, sub, aside }: { title: string; sub?: string; aside?: ReactNode }) {
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-[16px] font-semibold text-obc-charcoal">{title}</h2>
        {aside}
      </div>
      {sub && <p className="mt-1 font-body text-[12px] text-obc-muted">{sub}</p>}
    </div>
  );
}

export default function DashboardCharts({
  revenueChartData,
  sportDistribution,
  summary,
  comproSummary,
  websiteItems,
  loading,
}: Props) {
  return (
    <>
      <section className="mt-4">
        <div className={`${cardClass} min-w-0 p-4 sm:p-6`}>
          <CardTitle
            title="Tren pendapatan bulanan"
            sub={`Tahun ${new Date().getFullYear()} · berdasarkan tanggal pembayaran`}
          />
          <div className="mb-3 flex flex-wrap gap-x-6 gap-y-2">
            {summary && (
              <p className="flex items-center gap-2 font-body text-[12px] text-obc-muted">
                <span className="size-2.5 rounded-sm bg-[#004000]" />
                Booking olahraga
              </p>
            )}
            {comproSummary && (
              <p className="flex items-center gap-2 font-body text-[12px] text-obc-muted">
                <span className="size-2.5 rounded-sm bg-[#E0A526]" />
                Invoice perusahaan
              </p>
            )}
          </div>
          {revenueChartData.length ? (
            <div className="h-[240px] sm:h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueChartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="sportRevenueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#004000" stopOpacity={0.24} />
                      <stop offset="100%" stopColor="#004000" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="invoiceRevenueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#E0A526" stopOpacity={0.24} />
                      <stop offset="100%" stopColor="#E0A526" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#E2DFD2" strokeDasharray="3 3" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#6F6B6E" }} />
                  <Tooltip
                    formatter={(value, name) => [
                      rupiah(Number(value)),
                      name === "sportRevenue" ? "Booking olahraga" : "Invoice perusahaan",
                    ]}
                    contentStyle={{ borderRadius: 12, border: "1px solid #E2DFD2", fontSize: 12 }}
                  />
                  {summary && (
                    <Area type="monotone" dataKey="sportRevenue" name="Booking olahraga" stroke="#004000" strokeWidth={2.5} fill="url(#sportRevenueFill)" connectNulls />
                  )}
                  {comproSummary && (
                    <Area type="monotone" dataKey="invoiceRevenue" name="Invoice perusahaan" stroke="#E0A526" strokeWidth={2.5} fill="url(#invoiceRevenueFill)" connectNulls />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center font-body text-[13px] text-obc-muted">
              {loading ? "Memuat data..." : "Belum ada data pendapatan untuk tahun ini."}
            </p>
          )}
        </div>
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className={`${cardClass} min-w-0 p-4 sm:p-6`}>
          <CardTitle title="Booking per cabang olahraga" sub="Jumlah booking berdasarkan jenis olahraga" />
          {sportDistribution.length ? (
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
              <div className="relative h-[190px] w-[190px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={sportDistribution} dataKey="count" nameKey="sport" innerRadius={58} outerRadius={88} paddingAngle={2} stroke="none">
                      {sportDistribution.map((item, index) => (
                        <Cell key={item.sport} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                  <div>
                    <p className="font-heading text-[20px] font-bold">
                      {summary?.kpi.totalBookings.toLocaleString("id-ID") ?? "—"}
                    </p>
                    <p className="font-body text-[11px] text-obc-muted">Booking</p>
                  </div>
                </div>
              </div>
              <ul className="space-y-3 font-body text-[13px]">
                {sportDistribution.map((item, index) => (
                  <li key={item.sport} className="flex items-center gap-2">
                    <span className="size-2.5 rounded-sm" style={{ background: chartColors[index % chartColors.length] }} />
                    <span className="text-obc-muted">{item.sport}</span>
                    <span className="font-semibold">{item.count.toLocaleString("id-ID")}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="py-16 text-center font-body text-[13px] text-obc-muted">
              {loading ? "Memuat data..." : "Belum ada data booking olahraga."}
            </p>
          )}
        </div>
        <div className={`${cardClass} min-w-0 p-4 sm:p-6`}>
          <CardTitle title="Data website" sub="Aset dan akun yang tersedia" />
          <ul className="divide-y divide-obc-border">
            {websiteItems.map((item) => (
              <li key={item.label} className="flex items-center gap-3 py-3">
                <item.icon size={17} className="text-obc-green" />
                <span className="flex-1 font-body text-[13px] text-obc-muted">{item.label}</span>
                <span className="font-heading text-[15px] font-semibold">
                  {loading && item.value === undefined
                    ? "..."
                    : (item.value?.toLocaleString("id-ID") ?? "—")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
