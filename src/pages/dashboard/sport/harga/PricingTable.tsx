import { useEffect, useMemo, useState } from "react";
import { Check, Plus, Search, SlidersHorizontal } from "lucide-react";
import Pagination from "../../components/common/Pagination";
import { useDebouncedValue } from "../../components/hooks/useDebouncedValue";
import type { ActiveStatus, PricingRule, SportType } from "../../services/sport/SportService";
import { sportOptions, tableSportTypes, type CourtResource } from "../../services/sport/courtService";
import PricingRuleRow, { dayLabels } from "./PricingRuleRow";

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

  useEffect(() => {
    onSelectionChange?.({ resource: selectedResource, sport: selectedSport });
  }, [onSelectionChange, selectedResource, selectedSport]);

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
              placeholder="Cari jam, hari, olahraga, tarif..."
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
                  <PricingRuleRow
                    key={rule.id}
                    rule={rule}
                    selectedResource={selectedResource}
                    rateUnitLabel={rateUnitLabel}
                    canManage={canManage}
                    onStatusChange={onStatusChange}
                    onView={onView}
                    onEdit={onEdit}
                    onDuplicate={onDuplicate}
                    onDelete={onDelete}
                  />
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
