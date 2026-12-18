import { useEffect, useState } from "react";
import {
  Activity,
  CalendarClock,
  ChevronRight,
  Eye,
  Globe2,
  Monitor,
  Users,
  X,
} from "lucide-react";
import type { ActivityRecord } from "../../services/admin/logsService";

type Props = {
  activities: ActivityRecord[];
  loading: boolean;
};

const actionLabels: Record<string, string> = {
  create: "Membuat",
  update: "Mengubah",
  delete: "Menghapus",
  event: "Aktivitas",
};

const actionClasses: Record<string, string> = {
  create: "bg-[#E7F5D0] text-[#1F3320]",
  update: "bg-[#EBEEDC] text-[#404F14]",
  delete: "bg-[#FDF2F2] text-[#B42318]",
  event: "bg-[#F1EFE8] text-[#68665F]",
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime()))
    return { date: "Waktu tidak valid", time: "" };
  return {
    date: date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    time: date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
  };
}

function describeValues(value: unknown) {
  if (value === null || value === undefined) return "Tidak ada data perubahan.";
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}

export default function ActivityTable({ activities, loading }: Props) {
  const [selectedActivity, setSelectedActivity] =
    useState<ActivityRecord | null>(null);

  useEffect(() => {
    if (!selectedActivity) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedActivity(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedActivity]);

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-obc-border bg-white shadow-[0_2px_12px_rgba(31,51,32,0.04)]">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-obc-border bg-[#FDFCF7] px-4 py-4 sm:px-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green">
              <Activity size={18} />
            </span>
            <div>
              <h2 className="font-heading text-[15px] font-semibold text-obc-charcoal">
                Riwayat aktivitas
              </h2>
              <p className="mt-0.5 text-[12px] text-obc-muted">
                Audit perubahan terbaru pada sistem
              </p>
            </div>
          </div>
          <span className="rounded-full border border-obc-border bg-white px-3 py-1.5 text-[11px] font-semibold text-obc-charcoal">
            {activities.length.toLocaleString("id-ID")} aktivitas
          </span>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-225 text-left">
            <thead>
              <tr className="border-b border-obc-border bg-white font-heading text-[10px] font-semibold uppercase tracking-wide text-obc-muted">
                <th className="px-5 py-3.5">Waktu</th>
                <th className="px-5 py-3.5">Aktor</th>
                <th className="px-5 py-3.5">Aksi</th>
                <th className="px-5 py-3.5">Entitas</th>
                <th className="px-5 py-3.5">Alamat IP</th>
                <th className="px-5 py-3.5 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="text-[13px]">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-16 text-center text-obc-muted"
                  >
                    <span className="inline-flex items-center gap-2">
                      <span className="size-4 animate-spin rounded-full border-2 border-obc-border border-t-obc-green" />
                      Memuat aktivitas...
                    </span>
                  </td>
                </tr>
              ) : activities.length ? (
                activities.map((activity) => {
                  const actor = activity.user ?? activity.customer;
                  const actorType = activity.user
                    ? "Staf"
                    : activity.customer
                      ? "Pelanggan"
                      : "Sistem";
                  const actorInitials =
                    actor?.name
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")
                      .toUpperCase() ?? "SYS";
                  const timestamp = formatDate(activity.createdAt);
                  const actionLabel =
                    actionLabels[activity.action] ?? activity.action;
                  return (
                    <tr
                      key={activity.id}
                      className="border-t border-obc-border align-middle transition-colors hover:bg-[#F8FAF4]"
                    >
                      <td className="whitespace-nowrap px-5 py-4">
                        <time
                          dateTime={activity.createdAt}
                          className="flex items-center gap-2.5"
                        >
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#F3F8E8] text-obc-green">
                            <CalendarClock size={15} />
                          </span>
                          <span>
                            <span className="block text-[12px] font-medium text-obc-charcoal">
                              {timestamp.date}
                            </span>
                            <span className="mt-0.5 block text-[10px] text-obc-muted">
                              {timestamp.time}
                            </span>
                          </span>
                        </time>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`grid size-8 shrink-0 place-items-center rounded-full text-[10px] font-bold ${activity.user ? "bg-[#E7F5D0] text-[#1F3320]" : activity.customer ? "bg-[#FBF0D3] text-[#8A6100]" : "bg-[#F1EFE8] text-[#68665F]"}`}
                          >
                            {actorInitials || <Users size={14} />}
                          </span>
                          <div className="min-w-0">
                            <p className="max-w-45 truncate text-[12px] font-semibold text-obc-charcoal">
                              {actor?.name ?? "Sistem"}
                            </p>
                            <p className="mt-0.5 max-w-45 truncate text-[10px] text-obc-muted">
                              {actor?.email ?? activity.actorType}
                              {actor?.role
                                ? ` · ${actor.role.replaceAll("_", " ")}`
                                : ` · ${actorType}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${actionClasses[activity.action] ?? actionClasses.event}`}
                        >
                          {actionLabel}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-[12px] font-medium capitalize text-obc-charcoal">
                          {activity.entityType.replaceAll("_", " ")}
                        </p>
                        <p
                          className="mt-1 max-w-42.5 truncate font-mono text-[10px] text-obc-muted"
                          title={activity.entityId}
                        >
                          {activity.entityId}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F7F7F2] px-2 py-1 font-mono text-[10px] text-obc-muted">
                          <Globe2 size={12} />
                          {activity.ipAddress ?? "-"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setSelectedActivity(activity)}
                            aria-label={`Lihat detail aktivitas ${actionLabel.toLowerCase()} ${activity.entityType}`}
                            title="Lihat detail"
                            className="grid size-9 place-items-center rounded-lg border border-obc-border bg-white text-obc-green transition-colors hover:border-obc-green hover:bg-[#F3F8E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CDF178]"
                          >
                            <Eye size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <span className="mx-auto grid size-11 place-items-center rounded-full bg-[#F3F8E8] text-obc-green">
                      <Activity size={19} />
                    </span>
                    <p className="mt-3 text-[13px] font-semibold text-obc-charcoal">
                      Belum ada aktivitas
                    </p>
                    <p className="mt-1 text-[12px] text-obc-muted">
                      Aktivitas terbaru akan muncul di sini.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      {selectedActivity && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedActivity(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="activity-detail-title"
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-obc-border bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-obc-border bg-[#FDFCF7] px-5 py-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green">
                  <Activity size={18} />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-obc-green">
                    Detail audit log
                  </p>
                  <h2
                    id="activity-detail-title"
                    className="mt-1 truncate font-heading text-lg font-bold text-obc-charcoal"
                  >
                    {actionLabels[selectedActivity.action] ??
                      selectedActivity.action}{" "}
                    {selectedActivity.entityType.replaceAll("_", " ")}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedActivity(null)}
                aria-label="Tutup detail aktivitas"
                className="grid size-9 shrink-0 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:bg-obc-ivory hover:text-obc-charcoal"
              >
                <X size={17} />
              </button>
            </header>
            <div className="overflow-y-auto p-5 sm:p-6">
              <dl className="grid gap-x-5 gap-y-4 border-b border-obc-border pb-5 text-[12px] sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-wide text-obc-muted">
                    Waktu
                  </dt>
                  <dd className="mt-1 font-medium text-obc-charcoal">
                    {new Date(selectedActivity.createdAt).toLocaleString(
                      "id-ID",
                      { dateStyle: "long", timeStyle: "medium" },
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-wide text-obc-muted">
                    Aktor
                  </dt>
                  <dd className="mt-1 font-medium text-obc-charcoal">
                    {selectedActivity.user?.name ??
                      selectedActivity.customer?.name ??
                      "Sistem"}
                  </dd>
                  <dd className="text-[11px] text-obc-muted">
                    {selectedActivity.user?.email ??
                      selectedActivity.customer?.email ??
                      selectedActivity.actorType}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-wide text-obc-muted">
                    Entitas
                  </dt>
                  <dd className="mt-1 capitalize font-medium text-obc-charcoal">
                    {selectedActivity.entityType.replaceAll("_", " ")}
                  </dd>
                  <dd className="break-all font-mono text-[10px] text-obc-muted">
                    {selectedActivity.entityId}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-wide text-obc-muted">
                    Alamat IP
                  </dt>
                  <dd className="mt-1 font-mono text-obc-charcoal">
                    {selectedActivity.ipAddress ?? "-"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[10px] font-medium uppercase tracking-wide text-obc-muted">
                    Request ID
                  </dt>
                  <dd className="mt-1 break-all font-mono text-[11px] text-obc-charcoal">
                    {selectedActivity.requestId ?? "-"}
                  </dd>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-obc-muted">
                    <Monitor size={12} />
                    Perangkat / browser
                  </dt>
                  <dd className="mt-1 wrap-break-word text-[11px] leading-5 text-obc-charcoal">
                    {selectedActivity.userAgent ??
                      "Informasi perangkat tidak tersedia."}
                  </dd>
                </div>
              </dl>
              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                <section>
                  <h3 className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-obc-charcoal">
                    <span className="size-2 rounded-full bg-[#B42318]" />
                    Data sebelumnya
                  </h3>
                  <pre className="max-h-72 overflow-auto whitespace-pre-wrap wrap-break-word rounded-lg border border-obc-border bg-[#F8F8F5] p-3 font-mono text-[10px] leading-5 text-obc-charcoal">
                    {describeValues(selectedActivity.oldValues)}
                  </pre>
                </section>
                <section>
                  <h3 className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-obc-charcoal">
                    <span className="size-2 rounded-full bg-obc-green" />
                    Data baru
                  </h3>
                  <pre className="max-h-72 overflow-auto whitespace-pre-wrap wrap-break-word rounded-lg border border-[#DDE8D2] bg-[#F5F9EF] p-3 font-mono text-[10px] leading-5 text-obc-charcoal">
                    {describeValues(selectedActivity.newValues)}
                  </pre>
                </section>
              </div>
            </div>
            <footer className="flex justify-end border-t border-obc-border bg-[#FDFCF7] px-5 py-3 sm:px-6">
              <button
                type="button"
                onClick={() => setSelectedActivity(null)}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-obc-border bg-white px-3 text-[12px] font-medium text-obc-charcoal transition-colors hover:bg-obc-ivory"
              >
                Tutup
                <ChevronRight size={14} className="rotate-180" />
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
