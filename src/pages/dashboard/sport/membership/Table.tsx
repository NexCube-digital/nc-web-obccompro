import { useDebouncedValue } from "../../components/hooks/useDebouncedValue";
import { formatIdr as money } from "../../../../utils/formatters";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  CircleDollarSign,
  Clock3,
  MapPin,
  Pencil,
  Package,
  Search,
  Trash2,
} from "lucide-react";
import ThemedSelect from "../../components/common/ThemedSelect";
import type { ActiveStatus, MembershipPackage, SportType } from "../../services/sport/SportService";

type Props = {
  packages: MembershipPackage[];
  loading: boolean;
  onStatusChange: (item: MembershipPackage, status: ActiveStatus) => void;
  onEdit: (item: MembershipPackage) => void;
  onDelete: (item: MembershipPackage) => void;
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

type CategoryKey = "weekend-equipped" | "weekend-no-equipment" | "weekday-equipped" | "weekday-no-equipment" | "uncategorized";

const categories: { key: Exclude<CategoryKey, "uncategorized">; label: string; detail: string }[] = [
  { key: "weekend-equipped", label: "Weekend", detail: "Dengan alat" },
  { key: "weekend-no-equipment", label: "Weekend", detail: "Tanpa alat" },
  { key: "weekday-equipped", label: "Weekday", detail: "Dengan alat" },
  { key: "weekday-no-equipment", label: "Weekday", detail: "Tanpa alat" },
];

function getCategory(item: MembershipPackage): CategoryKey {
  if (item.dayOption === "weekend" && item.equipmentOption === "with_equipment") return "weekend-equipped";
  if (item.dayOption === "weekend" && item.equipmentOption === "without_equipment") return "weekend-no-equipment";
  if (item.dayOption === "weekday" && item.equipmentOption === "with_equipment") return "weekday-equipped";
  if (item.dayOption === "weekday" && item.equipmentOption === "without_equipment") return "weekday-no-equipment";
  return "uncategorized";
}

function getDisplayName(item: MembershipPackage) {
  const parts = [item.name];
  if (item.dayOption === "weekday") parts.push("Weekday");
  if (item.dayOption === "weekend") parts.push("Weekend");
  if (item.equipmentOption === "with_equipment") parts.push("Dengan Peralatan");
  if (item.equipmentOption === "without_equipment") parts.push("Tanpa Peralatan");
  if (item.startTime && item.endTime) parts.push(`${item.startTime}-${item.endTime}`);
  return parts.join(" ");
}

export default function MembershipTable({
  packages,
  loading,
  onStatusChange,
  onEdit,
  onDelete,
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
        ? visiblePackages.filter((item) => item.sportType === null)
        : visiblePackages.filter((item) => item.sportType === selectedSport),
  [visiblePackages, selectedSport]);
  const sportCounts = useMemo(() => {
    const counts: Partial<Record<SportType, number>> = {};
    visiblePackages.forEach((item) => {
      if (item.sportType) counts[item.sportType] = (counts[item.sportType] ?? 0) + 1;
    });
    return counts;
  }, [visiblePackages]);
  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryKey, number> = {
      "weekend-equipped": 0,
      "weekend-no-equipment": 0,
      "weekday-equipped": 0,
      "weekday-no-equipment": 0,
      uncategorized: 0,
    };
    sportPackages.forEach((item) => {
      counts[getCategory(item)] += 1;
    });
    return counts;
  }, [sportPackages]);
  const activeCategory = selectedCategory ??
    categories.find(({ key }) => categoryCounts[key] > 0)?.key ??
    "uncategorized";
  const categoryPackages = sportPackages.filter(
    (item) => getCategory(item) === activeCategory,
  );

  return (
    <>
      <header className="flex flex-col gap-4 border-b border-obc-border bg-[#FDFCF7] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h2 className="font-heading text-[14px] font-semibold text-obc-charcoal">
            Daftar paket membership
          </h2>
          <p className="mt-0.5 text-[11px] text-obc-muted">
            {categoryPackages.length} paket dalam kategori ini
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
          {(["all", ...(visiblePackages.some((item) => item.sportType === null) ? ["all_sports"] : []), ...Array.from(new Set(visiblePackages.map((item) => item.sportType).filter((sport): sport is SportType => Boolean(sport))))] as (SportType | "all" | "all_sports")[]).map((sport) => (
            <button
              key={sport}
              type="button"
              role="tab"
              aria-selected={selectedSport === sport}
              onClick={() => setSelectedSport(sport)}
              className={`h-8 shrink-0 rounded-full border px-3 text-[10px] font-semibold ${selectedSport === sport ? "border-obc-green bg-[#F3F8E8] text-obc-green" : "border-obc-border bg-white text-obc-muted hover:text-obc-charcoal"}`}
            >
              {sport === "all" ? `Semua olahraga (${visiblePackages.length})` : sport === "all_sports" ? `Cakupan semua (${visiblePackages.filter((item) => item.sportType === null).length})` : `${sport.replaceAll("_", " ")} (${sportCounts[sport] ?? 0})`}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4" role="tablist" aria-label="Kategori membership">
          {categories.map(({ key, label, detail }) => (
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
                <span className="mt-0.5 block text-[10px]">{detail}</span>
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
        ) : categoryPackages.length ? (
          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {categoryPackages.map((item) => (
              <article key={item.id} className="flex min-w-0 flex-col rounded-lg border border-obc-border bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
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
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#F1EFE8] px-2.5 py-1 text-[10px] font-semibold capitalize text-obc-charcoal">
                    {item.sportType ? item.sportType.replaceAll("_", " ") : "Semua olahraga"}
                  </span>
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] text-obc-muted">
                    <MapPin size={12} className="shrink-0 text-obc-green" />
                    <span className="truncate">{item.resource?.name || "Semua resource"}</span>
                  </span>
                </div>
                {item.description && <p className="mt-3 line-clamp-2 text-[11px] leading-5 text-obc-muted">{item.description}</p>}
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
                      {money(item.memberPrice)}
                    </p>
                    <p className="mt-0.5 pl-5.25 text-[10px] text-obc-muted">
                      <span className="line-through">{money(item.originalPrice)}</span>
                      <span className="ml-1.5 rounded bg-[#F3F8E8] px-1.5 py-0.5 font-semibold text-obc-green">-{item.discountPercent}%</span>
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex justify-end gap-1 border-t border-obc-border pt-3">
                  <button
                    type="button"
                    onClick={() => navigate("/admin/invoices", { state: { membershipInvoiceDraft: { package: item, sessions: Array.from({ length: item.totalSessions }, () => ({ bookingDate: "", startTime: "", endTime: "" })) } } })}
                    className="mr-auto inline-flex h-9 items-center justify-center rounded-lg bg-obc-green px-3 text-[11px] font-semibold text-white transition-colors hover:bg-obc-green-hover"
                  >
                    Pesan
                  </button>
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
                    title="Nonaktifkan paket membership"
                    aria-label={`Nonaktifkan paket ${item.name}`}
                    className="grid size-9 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:border-obc-red hover:bg-red-50 hover:text-obc-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            ))}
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
