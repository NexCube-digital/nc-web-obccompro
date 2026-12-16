import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Clock3 } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import { logsService, type ActivityRecord } from "../../services/admin/logsService";

function formatActor(record: ActivityRecord): string {
  if (record.user) {
    return `${record.user.name} (${record.user.role || record.actorType})`;
  }
  if (record.customer) {
    return `${record.customer.name} (${record.actorType})`;
  }
  return record.actorType || "system";
}

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function LogsManagement() {
  const activitiesQuery = useQuery({
    queryKey: ["admin-activities"],
    queryFn: () => logsService.getActivities(50),
    staleTime: 30_000,
  });

  const activities = activitiesQuery.data ?? [];
  const loading = activitiesQuery.isPending;

  useEffect(() => {
    if (activitiesQuery.error) {
      toast.error(
        activitiesQuery.error instanceof Error
          ? activitiesQuery.error.message
          : "Gagal memuat log aktivitas.",
      );
    }
  }, [activitiesQuery.error]);

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-screen-2xl px-3 py-5 sm:px-6 sm:py-7">
        <header className="relative mb-5 overflow-hidden rounded-xl bg-[#1F3320] px-5 py-5 text-white shadow-[0_8px_24px_rgba(31,51,32,0.12)] sm:px-7 sm:py-6">
          <div className="absolute inset-y-0 right-0 hidden w-[34%] border-l border-white/10 bg-white/[0.03] sm:block" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-[#CDF178] text-[#1F3320] shadow-sm">
                <Activity size={22} />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#CDF178]">
                  Audit sistem
                </p>
                <h1 className="mt-1 font-heading text-2xl font-bold">Log Aktivitas</h1>
                <p className="mt-1 max-w-xl text-[12px] leading-5 text-white/75">
                  Pantau riwayat aktivitas admin, staf, dan pelanggan pada platform OBC Group.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 border-t border-white/15 pt-4 sm:min-w-52 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
              <span className="grid size-10 place-items-center rounded-lg bg-white/10 text-[#CDF178]">
                <Clock3 size={18} />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-white/60">
                  Total log dimuat
                </p>
                <p className="mt-0.5 font-heading text-lg font-bold">50 terbaru</p>
              </div>
              <span className="ml-auto font-heading text-3xl font-bold text-[#CDF178]">
                {activities.length.toLocaleString("id-ID")}
              </span>
            </div>
          </div>
        </header>

        <section className="overflow-hidden rounded-xl border border-obc-border bg-white shadow-[0_1px_2px_rgba(52,49,51,0.04)]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-obc-border text-left text-sm">
              <thead className="bg-[#F6F8F3] text-xs font-semibold uppercase tracking-wide text-obc-muted">
                <tr>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Aktor</th>
                  <th className="px-4 py-3">Aksi</th>
                  <th className="px-4 py-3">Entitas</th>
                  <th className="px-4 py-3">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-obc-border">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-obc-muted">
                      Memuat log aktivitas...
                    </td>
                  </tr>
                ) : activities.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-obc-muted">
                      Belum ada catatan aktivitas.
                    </td>
                  </tr>
                ) : (
                  activities.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FAFBF8]">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-obc-muted">
                        {formatTimestamp(item.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-medium text-obc-charcoal">
                        {formatActor(item)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-full bg-[#EBEEDC] px-2.5 py-0.5 text-xs font-semibold text-[#404F14]">
                          {item.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-obc-charcoal">
                        {item.entityType} ({item.entityId})
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-obc-muted">
                        {item.ipAddress || "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
