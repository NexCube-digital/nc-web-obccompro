import { useDebouncedValue } from "../../components/hooks/useDebouncedValue";
import { formatIdr as money } from "../../../../utils/formatters";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  CircleDollarSign,
  Clock3,
  Pencil,
  Package,
  Search,
  Trash2,
} from "lucide-react";
import ThemedSelect from "../../components/common/ThemedSelect";
import type { ActiveStatus, MembershipPackage, MembershipSchedule, SportType } from "../../services/sport/SportService";

type Props = {
  packages: MembershipPackage[];
  loading: boolean;
  onStatusChange: (item: MembershipPackage, status: ActiveStatus) => void;
  onEdit: (item: MembershipPackage) => void;
  onDelete: (item: MembershipPackage) => void;
  selectionOnly?: boolean;
  onSelect?: (item: MembershipPackage) => void;
  selectedPackage?: MembershipPackage | null;
};

const packageStatuses: ActiveStatus[] = ["active", "inactive"];
const statusLabels: Record<ActiveStatus, string> = {
  active: "Aktif",
  inactive: "Nonaktif",
};
const statusClasses: Record<ActiveStatus, string> = {
  active: "!bg-[#E7F5D0] !text-[#1F3320]",
  inactive: "!bg-[#F1EFE8] !text-obc-muted",
};

type CategoryKey = "with-equipment" | "without-equipment" | "bundling-mizone" | "uncategorized";

const categories: { key: Exclude<CategoryKey, "uncategorized">; label: string }[] = [
  { key: "with-equipment", label: "Dengan alat" },
  { key: "without-equipment", label: "Tanpa alat" },
  { key: "bundling-mizone", label: "Bundling Mizone" },
];

function getCategory(item: MembershipPackage): CategoryKey {
  if (item.equipmentOption === "with_equipment") return "with-equipment";
  if (item.equipmentOption === "without_equipment") return "without-equipment";
  if (item.equipmentOption === "bundling_mizone") return "bundling-mizone";
  return "uncategorized";
}

function getDisplayName(item: MembershipPackage) {
  const parts = [item.name];
  if (item.dayOption === "weekday") parts.push("Weekday");
  if (item.dayOption === "weekend") parts.push("Weekend");
  if (item.equipmentOption === "with_equipment") parts.push("Dengan Alat");
  if (item.equipmentOption === "without_equipment") parts.push("Tanpa Alat");
  if (item.equipmentOption === "bundling_mizone") parts.push("Bundling Mizone");
  return parts.join(" ");
}

export default function MembershipTable({
  packages,
  loading,
  onStatusChange,
  onEdit,
  onDelete,
  selectionOnly = false,
  onSelect,
  selectedPackage = null,
}: Props) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey | null>(null);
  const [selectedSport, setSelectedSport] = useState<SportType | "all" | "all_sports">("all");
  const debouncedSearch = useDebouncedValue(search);
  const visiblePackages = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return packages.filter(
      (item) =>
        !query ||
        [
          item.name,
          item.nameEn,
          ...(item.sportTypes ?? []),
          item.description,
          item.descriptionEn,
          item.sportType,
          item.resource?.name,
          item.resource?.slug,
          String(item.totalSessions),
          String(item.validityDays),
          String(item.memberPrice),
          String(item.originalPrice),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query),
    );
  }, [packages, debouncedSearch]);
  const sportPackages = useMemo(() =>
    selectedSport === "all"
      ? visiblePackages
      : selectedSport === "all_sports"
        ? visiblePackages.filter((item) => !item.sportTypes?.length && item.sportType === null)
        : visiblePackages.filter((item) =>
            item.sportTypes?.includes(selectedSport) ||
            (!item.sportTypes?.length && item.sportType === selectedSport)),
  [visiblePackages, selectedSport]);
  const sportCounts = useMemo(() => {
    const counts: Partial<Record<SportType, number>> = {};
    visiblePackages.forEach((item) => {
      const selectedSports = item.sportTypes?.length
        ? item.sportTypes
        : item.sportType
          ? [item.sportType]
          : [];
      selectedSports.forEach((sport) => {
        counts[sport] = (counts[sport] ?? 0) + 1;
      });
    });
    return counts;
  }, [visiblePackages]);
  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryKey, number> = {
      "with-equipment": 0,
      "without-equipment": 0,
      "bundling-mizone": 0,
      uncategorized: 0,
    };
    sportPackages.forEach((item) => {
      counts[getCategory(item)] += item.schedules?.length || 1;
    });
    return counts;
  }, [sportPackages]);
  const activeCategory = selectedCategory ??
    categories.find(({ key }) => categoryCounts[key] > 0)?.key ??
    "uncategorized";
  const categoryPackages = sportPackages.filter(
    (item) => getCategory(item) === activeCategory,
  );
  const scheduleCards = categoryPackages.reduce<Array<{ item: MembershipPackage; schedule: MembershipSchedule | null }>>(
    (cards, item) => {
      if (item.schedules?.length) {
        cards.push(...item.schedules.map((schedule) => ({ item, schedule })));
      } else {
        cards.push({ item, schedule: null });
      }
      return cards;
    },
    [],
  );

  return (
    <>
      <header className="flex flex-col gap-4 border-b border-obc-border bg-[#FDFCF7] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h2 className="font-heading text-[14px] font-semibold text-obc-charcoal">
            Daftar paket membership
          </h2>
          <p className="mt-0.5 text-[11px] text-obc-muted">
            {scheduleCards.length} jadwal dalam kategori ini
            {debouncedSearch.trim() ? ` · ${visiblePackages.length} hasil pencarian` : ""}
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
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari paket membership..."
            aria-label="Cari paket membership"
            className="h-10 w-full rounded-lg border border-obc-border bg-white pl-9 pr-3 text-[12px] outline-none transition-colors focus:border-obc-green focus:ring-2 focus:ring-[#CDF178]"
          />
        </label>
      </header>
      <div className="border-b border-obc-border bg-white px-4 py-4 sm:px-5">
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Kategori olahraga">
          {(["all", ...(visiblePackages.some((item) => !item.sportTypes?.length && item.sportType === null) ? ["all_sports"] : []), ...Array.from(new Set(visiblePackages.flatMap((item) => item.sportTypes?.length ? item.sportTypes : item.sportType ? [item.sportType] : [])))] as (SportType | "all" | "all_sports")[]).map((sport) => (
            <button
              key={sport}
              type="button"
              role="tab"
              aria-selected={selectedSport === sport}
              onClick={() => setSelectedSport(sport)}
              className={`h-8 shrink-0 rounded-full border px-3 text-[10px] font-semibold ${selectedSport === sport ? "border-obc-green bg-[#F3F8E8] text-obc-green" : "border-obc-border bg-white text-obc-muted hover:text-obc-charcoal"}`}
            >
              {sport === "all" ? `Semua olahraga (${visiblePackages.length})` : sport === "all_sports" ? `Cakupan semua (${visiblePackages.filter((item) => !item.sportTypes?.length && item.sportType === null).length})` : `${sport.replaceAll("_", " ")} (${sportCounts[sport] ?? 0})`}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="tablist" aria-label="Kategori membership">
          {categories.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeCategory === key}
              onClick={() => setSelectedCategory(key)}
              className={`flex min-h-14 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CDF178] ${
                activeCategory === key
                  ? "border-obc-green bg-[#F3F8E8] text-obc-charcoal"
                  : "border-obc-border bg-white text-obc-muted hover:bg-[#FAFBF7]"
              }`}
            >
              <span>
                <span className="block text-[12px] font-semibold">{label}</span>
              </span>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-[11px] font-bold text-obc-charcoal">
                {categoryCounts[key]}
              </span>
            </button>
          ))}
        </div>
        {categoryCounts.uncategorized > 0 && (
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "uncategorized"}
            onClick={() => setSelectedCategory("uncategorized")}
            className={`mt-2 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
              activeCategory === "uncategorized"
                ? "bg-[#F1EFE8] text-obc-charcoal"
                : "text-obc-muted hover:bg-[#F8F7F2]"
            }`}
          >
            Belum dikategorikan ({categoryCounts.uncategorized})
          </button>
        )}
      </div>
      <div role="tabpanel" className="bg-[#FAFBF7] p-4 sm:p-5">
        {loading ? (
          <div className="py-16 text-center text-[12px] text-obc-muted">
            <span className="inline-flex items-center gap-2">
              <span className="size-4 animate-spin rounded-full border-2 border-obc-border border-t-obc-green" />
              Memuat paket membership...
            </span>
          </div>
        ) : scheduleCards.length ? (
          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {scheduleCards.map(({ item, schedule }, scheduleIndex) => {
              const isSelected = selectedPackage?.id === item.id &&
                selectedPackage.startTime === (schedule?.startTime ?? item.startTime) &&
                selectedPackage.endTime === (schedule?.endTime ?? item.endTime);
              return (
              <article key={`${item.id}-${schedule?.startTime}-${schedule?.endTime}-${scheduleIndex}`} className={`flex min-w-0 flex-col rounded-lg border bg-white p-4 shadow-sm transition-shadow hover:shadow-md ${isSelected ? "border-obc-green ring-1 ring-obc-green" : "border-obc-border"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green">
                      <Package size={17} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-[13px] font-semibold text-obc-charcoal" title={getDisplayName(item)}>{getDisplayName(item)}</h3>
                      {item.nameEn && <p className="mt-0.5 truncate text-[10px] text-obc-muted" title={item.nameEn}>{item.nameEn}</p>}
                    </div>
                  </div>
                  {!selectionOnly && (
                    <ThemedSelect
                      label={`Status paket ${item.name}`}
                      value={item.status}
                      options={packageStatuses.map((status) => ({
                        value: status,
                        label: statusLabels[status],
                      }))}
                      onValueChange={(value) => onStatusChange(item, value as ActiveStatus)}
                      className={`h-8 w-fit shrink-0 rounded-full border-0 px-2.5 py-1.5 text-[10px] font-bold ${statusClasses[item.status]}`}
                    />
                  )}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="flex flex-wrap gap-1">
                    {(item.sportTypes?.length ? item.sportTypes : item.sportType ? [item.sportType] : []).map((sport) => (
                      <span key={sport} className="rounded-md bg-[#F1EFE8] px-2.5 py-1 text-[10px] font-semibold capitalize text-obc-charcoal">
                        {sport.replaceAll("_", " ")}
                      </span>
                    ))}
                    {!item.sportTypes?.length && !item.sportType && (
                      <span className="rounded-md bg-[#F1EFE8] px-2.5 py-1 text-[10px] font-semibold text-obc-charcoal">Semua olahraga</span>
                    )}
                  </span>
                </div>
                {item.description && <p className="mt-3 line-clamp-2 text-[11px] leading-5 text-obc-muted">{item.description}</p>}
                {(schedule || (item.startTime && item.endTime)) && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-obc-green">
                    <Clock3 size={13} className="shrink-0" />
                    <span>
                      {schedule ? `${schedule.startTime}–${schedule.endTime}` : `${item.startTime}–${item.endTime}`}
                    </span>
                  </div>
                )}
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-obc-border pt-3">
                  <div className="flex items-center gap-2">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#F3F8E8] text-obc-green"><Clock3 size={15} /></span>
                    <div>
                      <p className="text-[12px] font-semibold text-obc-charcoal">{item.totalSessions} sesi</p>
                      <p className="mt-0.5 text-[10px] text-obc-muted"><CalendarDays size={11} className="mr-1 inline" />{item.validityDays} hari</p>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-heading text-[14px] font-bold text-obc-charcoal">
                      <CircleDollarSign size={15} className="shrink-0 text-obc-green" />
                      {money(schedule?.memberPrice ?? item.memberPrice)}
                    </p>
                    <p className="mt-0.5 pl-5.25 text-[10px] text-obc-muted">
                      <span className="line-through">{money(schedule?.originalPrice ?? item.originalPrice)}</span>
                      <span className="ml-1.5 rounded bg-[#F3F8E8] px-1.5 py-0.5 font-semibold text-obc-green">-{schedule?.discountPercent ?? item.discountPercent}%</span>
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex justify-end gap-1 border-t border-obc-border pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      const selectedSchedule = schedule ?? (item.startTime && item.endTime
                        ? {
                            startTime: item.startTime,
                            endTime: item.endTime,
                            originalPrice: item.originalPrice,
                            memberPrice: item.memberPrice,
                            discountPercent: item.discountPercent,
                          }
                        : null);
                      const selectedPackage = selectedSchedule
                        ? {
                            ...item,
                            startTime: selectedSchedule.startTime,
                            endTime: selectedSchedule.endTime,
                            originalPrice: selectedSchedule.originalPrice,
                            memberPrice: selectedSchedule.memberPrice,
                            discountPercent: selectedSchedule.discountPercent,
                          }
                        : item;
                      if (selectionOnly) {
                        onSelect?.(selectedPackage);
                        return;
                      }
                      navigate("/admin/invoices", {
                        state: {
                          membershipInvoiceDraft: {
                            package: selectedPackage,
                            sessions: Array.from({ length: item.totalSessions }, () => ({
                              bookingDate: "",
                              startTime: selectedSchedule?.startTime ?? "",
                              endTime: selectedSchedule?.endTime ?? "",
                            })),
                          },
                        },
                      });
                    }}
                    className="mr-auto inline-flex h-9 items-center justify-center rounded-lg bg-obc-green px-3 text-[11px] font-semibold text-white transition-colors hover:bg-obc-green-hover"
                  >
                    Pesan
                  </button>
                  {!selectionOnly && (
                    <>
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        title="Ubah paket membership"
                        aria-label={`Ubah paket ${item.name}`}
                        className="grid size-9 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:border-obc-green hover:bg-[#F3F8E8] hover:text-obc-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CDF178]"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        title="Hapus paket membership"
                        aria-label={`Hapus paket ${item.name}`}
                        className="grid size-9 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:border-obc-red hover:bg-red-50 hover:text-obc-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </article>
              );
            })}
          </div>
        ) : (
          <div className="py-14 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-full bg-[#F3F8E8] text-obc-green">
              <Package size={19} />
            </span>
            <p className="mt-3 text-[13px] font-semibold text-obc-charcoal">
              {debouncedSearch.trim() ? "Paket tidak ditemukan" : "Belum ada paket di kategori ini"}
            </p>
            <p className="mt-1 text-[11px] text-obc-muted">
              {debouncedSearch.trim() ? "Coba kata kunci lain." : "Paket membership kategori ini akan muncul di sini."}
            </p>
          </div>
        )}
      </div>
    </>
  );
}
