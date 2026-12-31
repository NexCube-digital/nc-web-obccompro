import { useEffect, useMemo, useState } from "react";
import { Check, Clock3, Copy, Eye, Pencil, Plus, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import Pagination from "../../components/common/Pagination";
import { useDebouncedValue } from "../../components/hooks/useDebouncedValue";
import ThemedSelect from "../../components/common/ThemedSelect";
import type { ActiveStatus, PricingRule, SportType } from "../../services/sport/SportService";
import { sportOptions, tableSportTypes, type CourtResource } from "../../services/sport/courtService";
import { formatIdr } from "../../../../utils/formatters";

const sportLabel = (value: string) =>
  sportOptions.find((option) => option.value === value)?.label ?? value.replaceAll("_", " ");

type Props = {
  resources: CourtResource[];
  rules: PricingRule[];
  loading: boolean;
  canManage?: boolean;
  onStatusChange: (item: PricingRule, status: ActiveStatus) => void;
  onView: (item: PricingRule, resource: CourtResource | null) => void;
  onEdit: (item: PricingRule, resource: CourtResource | null) => void;
  onDuplicate?: (item: PricingRule, resource: CourtResource | null) => void;
  onCreateFor?: (resource: CourtResource | null, sport: string) => void;
  onSelectionChange?: (selection: { resource: CourtResource | null; sport: string }) => void;
  onDelete: (item: PricingRule) => void;
};

const PAGE_SIZE = 10;
const dayLabels: Record<PricingRule["dayType"], string> = {
  weekday: "Hari kerja",
  weekend: "Akhir pekan",
  holiday: "Hari libur",
};
const statusLabels: Record<ActiveStatus, string> = {
  active: "Aktif",
  inactive: "Nonaktif",
};
const statusClasses: Record<ActiveStatus, string> = {
  active: "!bg-[#E7F5D0] !text-[#1F3320]",
  inactive: "!bg-[#F1EFE8] !text-obc-muted",
};
const timePeriods = [
  { label: "Pagi", from: 0, to: 12 * 60, style: "bg-[#FBF0D3] text-[#8A6100]" },
  {
    label: "Siang",
    from: 12 * 60,
    to: 17 * 60,
    style: "bg-[#E7F5D0] text-[#1F3320]",
  },
  {
    label: "Malam",
    from: 17 * 60,
    to: 24 * 60,
    style: "bg-[#EAF4F0] text-[#296049]",
  },
];
const money = (value: number | null) =>
  value == null
    ? "-"
    : formatIdr(value);
const toMinutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

const getTimePeriods = (rule: PricingRule) => {
  const start = toMinutes(rule.tierStartTime);
  const end = toMinutes(rule.tierEndTime);
  return timePeriods.filter((period) => start < period.to && end > period.from);
};

const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours === 0) return `${minutes} menit`;
  return remainingMinutes === 0
    ? `${hours} jam`
    : `${hours} jam ${remainingMinutes} menit`;
};

const getMinimumBookingLabel = (
  rule: PricingRule,
  rateUnitLabel: "jam" | "2 jam",
) => {
  const minutes = Math.max(
    rule.minDurationMinutes ?? 0,
    rateUnitLabel === "2 jam" ? 120 : 60,
  );
  return `Min. booking ${formatDuration(minutes)} (${minutes} menit)`;
};

export default function PricingTable({
  resources,
  rules,
  loading,
  canManage = true,
  onStatusChange,
  onView,
  onEdit,
  onDuplicate,
  onCreateFor,
  onSelectionChange,
  onDelete,
}: Props) {
  const [selectedSport, setSelectedSport] = useState("all");
  const [selectedResourceId, setSelectedResourceId] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [page, setPage] = useState(1);
  const sports = Array.from(
    new Set(
      resources.flatMap((resource) =>
        resource.sportTypes.filter((sport) => !tableSportTypes.includes(sport)),
      ),
    ),
  ).map((value) => ({
    value,
    label: sportOptions.find((option) => option.value === value)?.label ?? value.replaceAll("_", " "),
  }));
  const filteredResources =
    selectedSport === "all"
      ? resources
      : resources.filter((resource) => resource.sportTypes.includes(selectedSport));
  const selectedResource =
    filteredResources.find((resource) => resource.id === selectedResourceId) ??
    filteredResources[0] ??
    null;
  const showSportFilter =
    sports.length > 0 &&
    !selectedResource?.sportTypes.some((sport) => tableSportTypes.includes(sport));
  const rateUnitLabel = selectedResource?.sportTypes.includes("sepakbola")
    ? "2 jam"
    : "jam";
  const resourceRules = useMemo(
    () =>
      rules.filter((rule) => {
        const matchesResource = selectedResource
          ? !rule.resource || rule.resource.id === selectedResource.id
          : !rule.resource;
        if (!matchesResource) return false;
        if (selectedSport === "all") return true;
        return !rule.sportTypes?.length || rule.sportTypes.includes(selectedSport as SportType);
      }),
    [rules, selectedResource?.id, selectedSport],
  );
  const filteredRules = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return resourceRules.filter(
      (rule) =>
        !query ||
        [
          rule.id,
          dayLabels[rule.dayType],
          ...(rule.sportTypes ?? []).map(sportLabel),
          rule.tierStartTime,
          rule.tierEndTime,
          String(rule.pricePerHour),
          String(rule.minBookingPrice ?? ""),
          String(rule.minDurationMinutes ?? ""),
          String(rule.priority),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query),
    );
  }, [resourceRules, debouncedSearch]);
  const totalPages = Math.max(1, Math.ceil(filteredRules.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filteredRules.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const changeResource = (resourceId: string) => {
    const nextResource = resources.find((resource) => resource.id === resourceId);
    if (nextResource?.sportTypes.some((sport) => tableSportTypes.includes(sport))) {
      setSelectedSport("all");
    }
    setSelectedResourceId(resourceId);
    setPage(1);
  };

  const changeSport = (sport: string) => {
    setSelectedSport(sport);
    setPage(1);
  };

  useEffect(() => {
    onSelectionChange?.({ resource: selectedResource, sport: selectedSport });
  }, [onSelectionChange, selectedResource, selectedSport]);

  const statusSelect = (rule: PricingRule) =>
    canManage ? (
      <ThemedSelect
        label={`Status tarif ${rule.tierStartTime} ${dayLabels[rule.dayType]}`}
        value={rule.status}
        options={(["active", "inactive"] as ActiveStatus[]).map((status) => ({
          value: status,
          label: statusLabels[status],
        }))}
        onValueChange={(value) => onStatusChange(rule, value as ActiveStatus)}
        className={`h-8 w-fit rounded-full border-0 px-2.5 py-1.5 text-[10px] font-bold ${statusClasses[rule.status]}`}
      />
    ) : (
      <span
        className={`inline-flex h-7 items-center rounded-full px-2.5 text-[10px] font-bold ${statusClasses[rule.status]}`}
      >
        {statusLabels[rule.status]}
      </span>
    );

  return (
    <div className="space-y-3">
      {showSportFilter && (
        <div className="rounded-xl border border-obc-border bg-white px-3 py-3 sm:px-4">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-obc-charcoal">
            <SlidersHorizontal size={14} className="text-obc-green" aria-hidden="true" />
            <span>Jenis olahraga</span>
            <span className="font-normal text-obc-muted">Pilih untuk menyaring lapang</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-0.5" aria-label="Filter jenis olahraga">
            {[{ value: "all", label: "Semua olahraga" }, ...sports].map((sport) => {
              const isSelected = selectedSport === sport.value;
              return (
                <button
                  key={sport.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => changeSport(sport.value)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CDF178] ${isSelected ? "border-obc-green bg-[#E7F5D0] text-[#1F3320] shadow-sm" : "border-obc-border bg-white text-obc-muted hover:border-obc-green hover:bg-[#F3F8E8] hover:text-obc-charcoal"}`}
                >
                  {isSelected && <Check size={13} aria-hidden="true" />}
                  {sport.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {filteredResources.length > 0 && (
        <div className="rounded-xl border border-obc-border bg-[#FDFCF7] p-3 sm:p-3.5">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1">
            <span className="text-[12px] font-semibold text-obc-charcoal">Pilih lapang</span>
            <span className="text-[10px] text-obc-muted">Klik nama lapang untuk melihat tarifnya</span>
          </div>
          <div
            role="tablist"
            aria-label="Filter lapang"
            className="flex gap-2 overflow-x-auto pb-0.5"
          >
            {filteredResources.map((resource) => {
              const isSelected = selectedResource?.id === resource.id;
              return (
                <button
                  key={resource.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => changeResource(resource.id)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2.5 text-[12px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CDF178] ${isSelected ? "border-obc-green bg-[#E7F5D0] text-[#1F3320] shadow-sm" : "border-obc-border bg-white text-obc-muted shadow-[0_1px_2px_rgba(31,51,32,0.06)] hover:border-obc-green hover:bg-white hover:text-obc-charcoal hover:shadow-md"}`}
                >
                  {isSelected && <Check size={14} aria-hidden="true" />}
                  {resource.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-obc-border bg-white shadow-[0_2px_12px_rgba(31,51,32,0.04)]">
        <header className="flex flex-col gap-3 border-b border-obc-border bg-[#FDFCF7] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="font-heading text-[14px] font-semibold text-obc-charcoal">
              {selectedResource?.name ?? "Aturan tarif umum"}
            </h2>
            <p className="mt-0.5 text-[11px] text-obc-muted">
              {filteredRules.length} aturan tarif
              {selectedResource && rules.some((rule) => !rule.resource)
                ? " termasuk aturan umum"
                : ""}
            </p>
          </div>
          <label className="relative block w-full sm:w-75">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-obc-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Cari jam, hari, tarif..."
              aria-label="Cari aturan tarif lapang"
              className="h-10 w-full rounded-lg border border-obc-border bg-white pl-9 pr-3 text-[12px] outline-none transition-colors focus:border-obc-green focus:ring-2 focus:ring-[#CDF178]"
            />
          </label>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-230 text-left text-[12px]">
            <thead>
              <tr className="border-b border-obc-border bg-white font-heading text-[10px] font-semibold uppercase tracking-wide text-obc-muted">
                <th className="px-4 py-3.5">Jam & hari</th>
                <th className="px-4 py-3.5">Periode</th>
                <th className="px-4 py-3.5">Tarif / {rateUnitLabel}</th>
                <th className="px-4 py-3.5">Batas booking</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-16 text-center text-obc-muted"
                  >
                    <span className="inline-flex items-center gap-2">
                      <span className="size-4 animate-spin rounded-full border-2 border-obc-border border-t-obc-green" />
                      Memuat tarif lapang...
                    </span>
                  </td>
                </tr>
              ) : rows.length ? (
                rows.map((rule) => (
                  <tr
                    key={rule.id}
                    className="border-t border-obc-border transition-colors hover:bg-[#F8FAF4]"
                  >
                    <td className="whitespace-nowrap px-4 py-4">
                      <p className="inline-flex items-center gap-1.5 font-semibold text-obc-charcoal">
                        <Clock3 size={14} className="text-obc-green" />
                        {rule.tierStartTime}–{rule.tierEndTime}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-1">
                        <span className="rounded-md bg-[#F1EFE8] px-2 py-1 text-[10px] font-medium text-obc-charcoal">
                          {dayLabels[rule.dayType]}
                        </span>
                        {rule.sportTypes?.length ? (
                          rule.sportTypes.map((sport) => (
                            <span
                              key={sport}
                              className="rounded-md bg-[#E7F5D0] px-2 py-1 text-[10px] font-semibold text-[#1F3320]"
                            >
                              {sportLabel(sport)}
                            </span>
                          ))
                        ) : (
                          <span className="rounded-md bg-[#F3F3EE] px-2 py-1 text-[10px] font-medium text-obc-muted">
                            Semua olahraga di lapang ini
                          </span>
                        )}
                      </p>
                      {!rule.resource && (
                        <p className="mt-1 text-[9px] text-obc-muted">
                          Berlaku untuk semua lapang
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1">
                        {getTimePeriods(rule).map((period) => (
                          <span
                            key={period.label}
                            className={`rounded-md px-2 py-1 text-[10px] font-semibold ${period.style}`}
                          >
                            {period.label}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <p className="font-heading text-[14px] font-bold text-obc-charcoal">
                        {money(rule.pricePerHour)}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {rule.minBookingPrice != null && (
                        <p className="font-medium text-obc-charcoal">
                          Minimum harga {money(rule.minBookingPrice)}
                        </p>
                      )}
                      <p className="mt-1">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#E7F5D0] px-2 py-1 text-[10px] font-semibold text-[#1F3320]">
                          <Clock3 size={12} aria-hidden="true" />
                          {getMinimumBookingLabel(rule, rateUnitLabel)}
                        </span>
                      </p>
                    </td>
                    <td className="px-4 py-4">{statusSelect(rule)}</td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onView(rule, selectedResource)}
                          title="Lihat detail"
                          aria-label={`Detail tarif ${rule.tierStartTime} ${dayLabels[rule.dayType]}`}
                          className="grid size-9 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:border-obc-green hover:bg-[#F3F8E8] hover:text-obc-green"
                        >
                          <Eye size={14} />
                        </button>
                        {canManage && onDuplicate && (
                          <button
                            type="button"
                            onClick={() => onDuplicate(rule, selectedResource)}
                            title="Duplikat aturan tarif"
                            aria-label={`Duplikat tarif ${rule.tierStartTime} ${dayLabels[rule.dayType]}`}
                            className="grid size-9 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:border-obc-green hover:bg-[#F3F8E8] hover:text-obc-green"
                          >
                            <Copy size={14} />
                          </button>
                        )}
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => onEdit(rule, selectedResource)}
                              title="Edit aturan tarif"
                              aria-label={`Edit tarif ${rule.tierStartTime} ${dayLabels[rule.dayType]}`}
                              className="grid size-9 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:border-obc-green hover:bg-[#F3F8E8] hover:text-obc-green"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(rule)}
                              title="Hapus aturan tarif"
                              aria-label={`Hapus tarif ${rule.tierStartTime} ${dayLabels[rule.dayType]}`}
                              className="grid size-9 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:border-obc-red hover:bg-red-50 hover:text-obc-red"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center">
                    <span className="mx-auto grid size-11 place-items-center rounded-full bg-[#F3F8E8] text-obc-green">
                      <Search size={18} />
                    </span>
                    <p className="mt-3 text-[13px] font-semibold text-obc-charcoal">
                      {search.trim()
                        ? "Tidak ada hasil pada lapang ini"
                        : "Belum ada aturan tarif untuk lapang ini"}
                    </p>
                    <p className="mt-1 text-[11px] text-obc-muted">
                      {search.trim()
                        ? "Coba kata kunci lain."
                        : "Pilih lapang lain atau tambahkan aturan tarif."}
                    </p>
                    {!search.trim() && canManage && onCreateFor && (
                      <button
                        type="button"
                        onClick={() => onCreateFor(selectedResource, selectedSport)}
                        className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-obc-green px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-obc-green-hover"
                      >
                        <Plus size={14} />
                        Tambah aturan tarif
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={currentPage}
          totalPages={totalPages}
          onPageChange={setPage}
          totalItems={filteredRules.length}
          pageSize={PAGE_SIZE}
          itemLabel="aturan tarif"
          disabled={loading}
          className="flex flex-col gap-3 border-t border-obc-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
        />
      </section>
    </div>
  );
}
