import { ListFilter, RefreshCw, Search } from "lucide-react";
import ThemedSelect from "../../components/common/ThemedSelect";

type Props = {
  limit: number;
  query: string;
  loading: boolean;
  onLimitChange: (limit: number) => void;
  onQueryChange: (query: string) => void;
  onRefresh: () => void;
};

export default function ActivityFilters({
  limit,
  query,
  loading,
  onLimitChange,
  onQueryChange,
  onRefresh,
}: Props) {
  return (
    <section className="mb-4 flex flex-col gap-3 rounded-xl border border-obc-border bg-white p-3 shadow-[0_1px_3px_rgba(31,51,32,0.04)] sm:flex-row sm:items-center sm:justify-between sm:p-4">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-1 sm:flex-row sm:items-center">
        <div className="flex h-10 shrink-0 items-center gap-2 rounded-lg border border-obc-border bg-[#FDFCF7] px-3 text-[12px] font-medium text-obc-charcoal">
          <ListFilter size={14} className="text-obc-green" />
          <span>Aktivitas</span>
          <ThemedSelect
            label="Jumlah aktivitas yang dimuat"
            value={String(limit)}
            options={[
              { value: "20", label: "20" },
              { value: "50", label: "50" },
              { value: "100", label: "100" },
            ]}
            onValueChange={(value) => onLimitChange(Number(value))}
            className="h-8 w-20 border-0 bg-transparent px-1 shadow-none"
          />
        </div>
        <label className="relative block w-full sm:w-75">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-obc-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Cari aktor, aksi, entitas..."
            className="h-10 w-full rounded-lg border border-obc-border bg-[#FDFCF7] pl-9 pr-3 text-[13px] outline-none transition-colors focus:border-obc-green focus:bg-white focus:ring-2 focus:ring-[#CDF178]"
          />
        </label>
      </div>
      <button
        type="button"
        onClick={onRefresh}
        disabled={loading}
        aria-label="Muat ulang aktivitas"
        title="Muat ulang aktivitas"
        className="grid size-10 shrink-0 place-items-center self-end rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:border-obc-green hover:bg-[#F3F8E8] hover:text-obc-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CDF178] disabled:cursor-wait disabled:opacity-50 sm:self-auto"
      >
        <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
      </button>
    </section>
  );
}
