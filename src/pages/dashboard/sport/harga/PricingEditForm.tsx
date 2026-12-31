import { useEffect, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  Clock3,
  LoaderCircle,
  Package,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import FormGuidelines from "../../../../components/ui/FormGuidelines";
import ThemedSelect from "../../components/common/ThemedSelect";
import IndonesianCurrencyInput from "../../components/common/IndonesianCurrencyInput";
import { sportOptions } from "../../services/sport/courtService";
import type {
  ActiveStatus,
  PricingPackage,
  PricingPackageUpdateInput,
  PricingRule,
  PricingRuleCreateInput,
  PricingRuleUpdateInput,
  SportType,
} from "../../services/sport/SportService";

const sportLabel = (value: string) =>
  sportOptions.find((option) => option.value === value)?.label ?? value.replaceAll("_", " ");

const dayLabels: Record<PricingRule["dayType"], string> = {
  weekday: "Hari kerja",
  weekend: "Akhir pekan",
  holiday: "Hari libur",
};

const GLOBAL_RESOURCE_VALUE = "__global__";

const toMinutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return (hour ?? 0) * 60 + (minute ?? 0);
};

export type PricingRuleDraft = Partial<
  Pick<
    PricingRule,
    | "resource"
    | "sportTypes"
    | "dayType"
    | "tierStartTime"
    | "tierEndTime"
    | "pricePerHour"
    | "minBookingPrice"
    | "minDurationMinutes"
    | "priority"
    | "status"
  >
>;

type PricingItem = PricingRule | PricingPackage;
type Props = {
  item: PricingItem | null;
  initialDraft?: PricingRuleDraft | null;
  existingRules?: PricingRule[];
  resources?: Array<{ id: string; name: string; sportTypes?: SportType[] }>;
  rateUnitLabel?: "jam" | "2 jam";
  onClose: () => void;
  onSave: (
    payload: PricingRuleCreateInput | PricingRuleUpdateInput | PricingPackageUpdateInput,
  ) => Promise<void>;
};

const sports: SportType[] = [
  "futsal",
  "badminton",
  "basketball",
  "pickleball",
  "table_tennis",
  "billiard",
  "sepakbola",
];
const inputClass =
  "mt-1 h-11 w-full rounded-lg border border-obc-border bg-[#FDFCF7] px-3 text-[13px] text-obc-charcoal outline-none transition-colors focus:border-obc-green focus:bg-white focus:ring-2 focus:ring-[#CDF178]";
const labelClass = "block text-[11px] font-semibold text-obc-charcoal";

const timeOptions = Array.from({ length: 25 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);

function ScheduleTimePicker({
  label,
  value,
  onChange,
  minimumTime,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  minimumTime?: string;
}) {
  const [open, setOpen] = useState(false);
  const options = label.includes("selesai")
    ? timeOptions
    : timeOptions.filter((time) => time !== "24:00");
  const periods = [
    { label: "Pagi", style: "bg-[#FBF0D3] text-[#8A6100]", items: options.filter((time) => Number(time.slice(0, 2)) < 12) },
    { label: "Siang", style: "bg-[#EAF4F0] text-[#296049]", items: options.filter((time) => Number(time.slice(0, 2)) >= 12 && Number(time.slice(0, 2)) < 17) },
    { label: "Malam", style: "bg-[#EEEAF7] text-[#5B4B7A]", items: options.filter((time) => Number(time.slice(0, 2)) >= 17) },
  ];

  return (
    <fieldset>
      <legend className="text-[11px] font-bold uppercase tracking-wide text-obc-charcoal">{label}</legend>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`mt-2 flex h-11 w-full items-center justify-between rounded-lg border px-3 text-[12px] font-semibold transition-colors ${open ? "border-obc-green bg-[#F3F8E8] text-obc-charcoal" : "border-obc-border bg-white text-obc-muted hover:border-obc-green/60 hover:text-obc-charcoal"}`}
      >
        <span className="flex items-center gap-2"><Clock3 size={15} className="text-obc-green" /><span className="font-heading text-[13px] tabular-nums">{value || "Pilih waktu"}</span></span>
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>
      {open && (
        <div className="mt-2 space-y-2 rounded-lg border border-obc-border bg-[#FDFCF7] p-3">
          {periods.map((period) => period.items.length > 0 && (
            <div key={period.label}>
              <span className={`mb-1.5 inline-flex h-6 items-center rounded-md px-2 text-[9px] font-bold uppercase tracking-wide ${period.style}`}>{period.label}</span>
              <div className="grid grid-cols-4 gap-2">
                {period.items.map((time) => {
                  const selected = value === time;
                  const disabled = Boolean(minimumTime && time <= minimumTime);
                  return (
                    <label key={time} className={`relative flex h-10 cursor-pointer items-center justify-center rounded-md border px-2 text-[12px] font-semibold tabular-nums transition-all ${disabled ? "cursor-not-allowed border-obc-border bg-[#F1F1ED] text-obc-muted/45" : selected ? "border-obc-green bg-[#E9F4D6] text-obc-green shadow-[0_0_0_1px_rgba(154,173,62,0.12)]" : "border-obc-border bg-white text-obc-muted hover:border-obc-green/60 hover:bg-[#FAFCF5] hover:text-obc-charcoal"}`}>
                      <input type="checkbox" checked={selected} disabled={disabled} onChange={(event) => { if (event.target.checked) { onChange(time); setOpen(false); } else if (selected) onChange(""); }} className="sr-only" />
                      {time}
                      {selected && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-obc-green" />}
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </fieldset>
  );
}

export default function PricingEditForm({
  item,
  initialDraft = null,
  existingRules = [],
  resources = [],
  rateUnitLabel = "jam",
  onClose,
  onSave,
}: Props) {
  const isRule = item ? "dayType" in item : true;
  const isEdit = Boolean(item);
  const sourceRule = isRule && item && "dayType" in item ? item : null;
  const initialRuleSource = sourceRule ?? initialDraft;
  const [resourceId, setResourceId] = useState(
    initialRuleSource?.resource?.id ?? "",
  );
  const selectedResource = resources.find((resource) => resource.id === resourceId);
  const effectiveRateUnitLabel: "jam" | "2 jam" = selectedResource?.sportTypes?.includes("sepakbola")
    ? "2 jam"
    : resourceId
      ? "jam"
      : rateUnitLabel;
  const minimumBookingHours = effectiveRateUnitLabel === "2 jam" ? 2 : 1;
  const [dayType, setDayType] = useState<PricingRule["dayType"]>(
    initialRuleSource?.dayType ?? "weekday",
  );
  const [tierStart, setTierStart] = useState(
    initialRuleSource?.tierStartTime ?? "07:00",
  );
  const [tierEnd, setTierEnd] = useState(
    initialRuleSource?.tierEndTime ?? "15:00",
  );
  const [pricePerHour, setPricePerHour] = useState(
    initialRuleSource?.pricePerHour != null ? String(initialRuleSource.pricePerHour) : "",
  );
  const [minBookingPrice, setMinBookingPrice] = useState(
    initialRuleSource?.minBookingPrice != null ? String(initialRuleSource.minBookingPrice) : "",
  );
  const [minimumBookingDuration, setMinimumBookingDuration] = useState(() =>
    isRule
      ? String(Math.max(minimumBookingHours, (initialRuleSource?.minDurationMinutes ?? 0) / 60))
      : String(minimumBookingHours),
  );
  const [priority, setPriority] = useState(
    initialRuleSource?.priority != null ? String(initialRuleSource.priority) : "10",
  );
  const [ruleStatus, setRuleStatus] = useState<ActiveStatus>(
    initialRuleSource?.status ?? "active",
  );
  const [name, setName] = useState(!isRule && item && "name" in item ? item.name : "");
  const [description, setDescription] = useState(
    !isRule && item && "description" in item ? (item.description ?? "") : "",
  );
  const [sportType, setSportType] = useState<SportType | "">(
    !isRule && item && "sportType" in item ? (item.sportType ?? "") : "",
  );
  const [durationHours, setDurationHours] = useState(
    !isRule && item && "durationMinutes" in item ? String(item.durationMinutes / 60) : "0.5",
  );
  const [packagePrice, setPackagePrice] = useState(
    !isRule && item && "packagePrice" in item ? String(item.packagePrice) : "",
  );
  const [discountPercent, setDiscountPercent] = useState(
    !isRule && item && "discountPercent" in item && item.discountPercent != null ? String(item.discountPercent) : "",
  );
  const [selectedSportTypes, setSelectedSportTypes] = useState<SportType[]>(() => {
    if (initialRuleSource?.sportTypes?.length) return initialRuleSource.sportTypes;
    const targetResourceId = initialRuleSource?.resource?.id;
    if (targetResourceId) {
      return resources.find((resource) => resource.id === targetResourceId)?.sportTypes ?? [];
    }
    return [];
  });
  const [saving, setSaving] = useState(false);

  const conflictingRule = (() => {
    if (!isRule || ruleStatus !== "active" || !tierStart || !tierEnd) return null;
    const startMin = toMinutes(tierStart);
    const endMin = toMinutes(tierEnd);
    if (endMin <= startMin) return null;
    return (
      existingRules.find((rule) => {
        if (rule.id === sourceRule?.id) return false;
        if (rule.status !== "active") return false;
        if ((rule.resource?.id ?? "") !== resourceId) return false;
        if (rule.dayType !== dayType) return false;
        const overlaps = startMin < toMinutes(rule.tierEndTime) && endMin > toMinutes(rule.tierStartTime);
        if (!overlaps) return false;
        if (selectedSportTypes.length === 0 || !rule.sportTypes?.length) return true;
        return selectedSportTypes.some((sport) => rule.sportTypes!.includes(sport));
      }) ?? null
    );
  })();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isRule) {
      if (!tierStart || !tierEnd || toMinutes(tierEnd) <= toMinutes(tierStart)) {
        toast.error("Pilih jam mulai dan jam selesai yang valid.");
        return;
      }
      const parsedPrice = Number(pricePerHour);
      if (pricePerHour === "" || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
        toast.error("Nominal tarif harus diisi dan tidak boleh negatif.");
        return;
      }
      const parsedDuration = Number(minimumBookingDuration);
      if (!Number.isFinite(parsedDuration) || parsedDuration < minimumBookingHours) {
        toast.error(`Batas booking minimum minimal ${minimumBookingHours} jam untuk lapang ini.`);
        return;
      }
      if (conflictingRule) {
        toast.error("Rentang waktu bentrok dengan aturan aktif lain pada lapang, hari, dan olahraga yang sama.");
        return;
      }
    }

    setSaving(true);
    try {
      const payload: PricingRuleCreateInput | PricingRuleUpdateInput | PricingPackageUpdateInput = isRule
        ? {
            resourceId: resourceId ? resourceId : null,
            sportTypes: selectedSportTypes.length ? selectedSportTypes : null,
            dayType,
            tierStart,
            tierEnd,
            pricePerHour: Number(pricePerHour),
            minBookingPrice: minBookingPrice !== "" ? Number(minBookingPrice) : null,
            minDurationMinutes: Math.max(
              minimumBookingHours * 60,
              Math.round(Number(minimumBookingDuration) * 60),
            ),
            priority: Math.min(100, Math.max(0, Math.round(Number(priority || 0)))),
            status: ruleStatus,
          }
        : {
            name: name.trim(),
            description,
            ...(sportType ? { sportType } : {}),
            durationMinutes: Math.round(Number(durationHours) * 60),
            packagePrice: Number(packagePrice),
            ...(discountPercent !== ""
              ? { discountPercent: Number(discountPercent) }
              : {}),
          };
      await onSave(payload);
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : isEdit
            ? "Gagal memperbarui item harga."
            : "Gagal menambahkan aturan tarif.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
      <form
        onSubmit={submit}
        aria-labelledby="pricing-edit-title"
        className="mb-5 flex w-full flex-col overflow-hidden rounded-xl border border-obc-border bg-white shadow-[0_2px_12px_rgba(31,51,32,0.04)]"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-obc-border bg-[#FDFCF7] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green">
              {isRule ? <Clock3 size={19} /> : <Package size={19} />}
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-obc-green">
                Katalog harga / {isEdit ? "Edit" : "Tambah"}
              </p>
              <h2
                id="pricing-edit-title"
                className="mt-1 truncate font-heading text-lg font-bold text-obc-charcoal"
              >
                {isRule
                  ? `${isEdit ? "Edit" : "Tambah"} aturan tarif per ${effectiveRateUnitLabel}`
                  : name || "Paket durasi"}
              </h2>
              <p className="mt-0.5 text-[11px] text-obc-muted">
                {isEdit
                  ? "Perbarui detail penerapan dan nominal harga."
                  : "Buat aturan tarif baru berdasarkan lapang, olahraga, hari, dan rentang jam."}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup"
            disabled={saving}
            onClick={onClose}
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:bg-obc-ivory hover:text-obc-charcoal disabled:opacity-50"
          >
            <X size={17} />
          </button>
        </header>
        <div className="flex justify-end border-b border-obc-border px-5 py-3 sm:px-6"><FormGuidelines sections={[{ title: "Aturan tarif", items: ["Pilih lapangan atau jenis olahraga yang benar untuk aturan ini.", "Pastikan rentang waktu, hari, dan periode berlaku sesuai aturan operasional.", "Nominal harga harus sesuai satuan yang ditampilkan pada form."] }, { title: "Pemeriksaan", items: ["Hindari rentang waktu atau periode yang tumpang tindih dengan aturan lain.", "Perubahan tarif dapat memengaruhi booking berikutnya; validasi nilainya sebelum menyimpan."] }]} /></div>
        <div className="overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
          {isRule ? (
            <>
              <section>
                <h3 className="flex items-center gap-2 font-heading text-[13px] font-semibold text-obc-charcoal">
                  <CalendarDays size={15} className="text-obc-green" />
                  Waktu berlaku
                </h3>
                <div className="mt-3 grid gap-4 border-t border-obc-border pt-4 sm:grid-cols-2">
                  <label className={labelClass}>
                      Lapangan
                      <ThemedSelect
                        label="Pilih lapangan"
                        value={resourceId || GLOBAL_RESOURCE_VALUE}
                        placeholder="Pilih lapangan"
                        options={[
                          { value: GLOBAL_RESOURCE_VALUE, label: "Semua lapang (Aturan umum)" },
                          ...resources.map((resource) => ({ value: resource.id, label: resource.name })),
                        ]}
                        onValueChange={(value) => {
                          const nextId = value === GLOBAL_RESOURCE_VALUE ? "" : value;
                          const nextResource = resources.find((resource) => resource.id === nextId);
                          const nextMinHours = nextResource?.sportTypes?.includes("sepakbola") ? 2 : 1;
                          setResourceId(nextId);
                          setSelectedSportTypes(nextResource?.sportTypes ?? []);
                          if (Number(minimumBookingDuration) < nextMinHours) {
                            setMinimumBookingDuration(String(nextMinHours));
                          }
                        }}
                        className="mt-1 h-11 w-full"
                      />
                    </label>
                  <label className={labelClass}>
                    Jenis hari
                    <ThemedSelect
                      label="Jenis hari tarif"
                      value={dayType}
                      options={[
                        { value: "weekday", label: "Hari kerja" },
                        { value: "weekend", label: "Akhir pekan" },
                        { value: "holiday", label: "Hari libur" },
                      ]}
                      onValueChange={(value) =>
                        setDayType(value as PricingRule["dayType"])
                      }
                      className="mt-1 h-11 w-full"
                    />
                  </label>
                  <fieldset className="sm:col-span-2">
                    <legend className="text-[12px] font-semibold text-obc-charcoal">Jenis olahraga</legend>
                    <p className="mt-1 text-[11px] text-obc-muted">Pilih satu atau lebih jenis olahraga yang berlaku untuk lapangan ini.</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                      {(sports.filter((sport) => !resourceId || (resources.find((resource) => resource.id === resourceId)?.sportTypes ?? []).includes(sport))).map((sport) => {
                        const selected = selectedSportTypes.includes(sport);
                        return (
                          <label key={sport} className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-[11px] transition-colors ${selected ? "border-[#9AAD3E] bg-[#F3F8E8] font-semibold text-obc-green" : "border-obc-border bg-[#FDFCF7] text-obc-muted hover:border-obc-green/50 hover:text-obc-charcoal"}`}>
                            <input type="checkbox" checked={selected} onChange={(event) => setSelectedSportTypes((current) => event.target.checked ? [...current, sport] : current.filter((value) => value !== sport))} className="size-4 accent-obc-green" />
                            {sportLabel(sport)}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                  <ScheduleTimePicker
                    label="Pilih jam mulai"
                    value={tierStart}
                    onChange={(value) => {
                      setTierStart(value);
                      if (tierEnd && value && tierEnd <= value) setTierEnd("");
                    }}
                  />
                  <ScheduleTimePicker
                    label="Pilih jam selesai"
                    value={tierEnd}
                    minimumTime={tierStart}
                    onChange={setTierEnd}
                  />
                  {conflictingRule && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-3 text-[12px] text-amber-900 sm:col-span-2"
                    >
                      <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
                      <div>
                        <p className="font-semibold">Rentang waktu bentrok dengan aturan aktif</p>
                        <p className="mt-0.5 text-[11px] text-amber-800">
                          {dayLabels[conflictingRule.dayType]} · {conflictingRule.tierStartTime}–{conflictingRule.tierEndTime}
                          {conflictingRule.sportTypes?.length
                            ? ` (${conflictingRule.sportTypes.map(sportLabel).join(", ")})`
                            : " (Semua olahraga)"}
                          . Sesuaikan jam, hari, olahraga, atau nonaktifkan salah satu aturan.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </section>
              <section className="mt-6">
                <h3 className="flex items-center gap-2 font-heading text-[13px] font-semibold text-obc-charcoal">
                  <CircleDollarSign size={15} className="text-obc-green" />
                  Tarif per {effectiveRateUnitLabel} & pengaturan
                </h3>
                <div className="mt-3 grid gap-4 border-t border-obc-border pt-4 sm:grid-cols-2">
                  <label className={labelClass}>
                    Tarif per {effectiveRateUnitLabel} (Rp)
                    <IndonesianCurrencyInput
                      className={inputClass}
                      value={pricePerHour}
                      onValueChange={setPricePerHour}
                      required
                    />
                  </label>
                  <label className={labelClass}>
                    Minimum harga booking (Rp)
                    <IndonesianCurrencyInput
                      className={inputClass}
                      value={minBookingPrice}
                      onValueChange={setMinBookingPrice}
                      placeholder="Opsional, kosongkan jika tidak ada"
                    />
                    <span className="mt-1 block font-normal text-obc-muted">
                      Opsional. Jika diisi, total sewa minimal sesuai nominal ini.
                    </span>
                  </label>
                  <label className={labelClass}>
                    Batas booking minimum (jam)
                    <input
                      className={inputClass}
                      type="number"
                      min={minimumBookingHours}
                      step="0.5"
                      value={minimumBookingDuration}
                      onChange={(event) =>
                        setMinimumBookingDuration(event.target.value)
                      }
                      required
                    />
                    <span className="mt-1 block font-normal text-obc-muted">
                      Minimum {minimumBookingHours} jam untuk lapang ini.
                    </span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className={labelClass}>
                      Prioritas (0–100)
                      <input
                        className={inputClass}
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        value={priority}
                        onChange={(event) => setPriority(event.target.value)}
                      />
                    </label>
                    <label className={labelClass}>
                      Status aturan
                      <ThemedSelect
                        label="Status aturan tarif"
                        value={ruleStatus}
                        options={[
                          { value: "active", label: "Aktif" },
                          { value: "inactive", label: "Nonaktif" },
                        ]}
                        onValueChange={(value) => setRuleStatus(value as ActiveStatus)}
                        className="mt-1 h-11 w-full"
                      />
                    </label>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <>
              <section>
                <h3 className="flex items-center gap-2 font-heading text-[13px] font-semibold text-obc-charcoal">
                  <Package size={15} className="text-obc-green" />
                  Informasi paket
                </h3>
                <div className="mt-3 grid gap-4 border-t border-obc-border pt-4 sm:grid-cols-2">
                  <label className={`${labelClass} sm:col-span-2`}>
                    Nama paket
                    <input
                      className={inputClass}
                      minLength={3}
                      maxLength={255}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                    />
                  </label>
                  <label className={`${labelClass} sm:col-span-2`}>
                    Deskripsi
                    <textarea
                      className="mt-1 w-full rounded-lg border border-obc-border bg-[#FDFCF7] px-3 py-2.5 text-[13px] text-obc-charcoal outline-none transition-colors focus:border-obc-green focus:bg-white focus:ring-2 focus:ring-[#CDF178]"
                      rows={3}
                      maxLength={1000}
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                    />
                  </label>
                  <label className={labelClass}>
                    Jenis olahraga
                    <ThemedSelect
                      label="Jenis olahraga paket"
                      value={sportType || "all"}
                      options={[
                        { value: "all", label: "Semua olahraga" },
                        ...sports.map((sport) => ({
                          value: sport,
                          label: sportLabel(sport),
                        })),
                      ]}
                      onValueChange={(value) =>
                        setSportType(
                          value === "all" ? "" : (value as SportType),
                        )
                      }
                      className="mt-1 h-11 w-full"
                      capitalize
                    />
                  </label>
                  <label className={labelClass}>
                    Durasi paket (jam)
                    <input
                      className={inputClass}
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={durationHours}
                      onChange={(event) => setDurationHours(event.target.value)}
                      required
                    />
                  </label>
                </div>
              </section>
              <section className="mt-6">
                <h3 className="flex items-center gap-2 font-heading text-[13px] font-semibold text-obc-charcoal">
                  <SlidersHorizontal size={15} className="text-obc-green" />
                  Harga dan promo
                </h3>
                <div className="mt-3 grid gap-4 border-t border-obc-border pt-4 sm:grid-cols-2">
                  <label className={labelClass}>
                    Harga paket (Rp)
                    <IndonesianCurrencyInput
                      className={inputClass}
                      value={packagePrice}
                      onValueChange={setPackagePrice}
                      required
                    />
                  </label>
                  <label className={labelClass}>
                    Diskon (%)
                    <input
                      className={inputClass}
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={discountPercent}
                      onChange={(event) =>
                        setDiscountPercent(event.target.value)
                      }
                    />
                  </label>
                </div>
              </section>
            </>
          )}
        </div>
        <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-obc-border bg-[#FDFCF7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-[10px] text-obc-muted">
            Pastikan waktu dan harga sesuai sebelum menyimpan.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="h-10 rounded-lg border border-obc-border bg-white px-4 text-[12px] font-medium text-obc-charcoal transition-colors hover:bg-obc-ivory disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-obc-green px-4 text-[12px] font-semibold text-white transition-colors hover:bg-obc-green-hover disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? (
                <>
                  <LoaderCircle size={15} className="animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <CircleDollarSign size={15} />
                  {isEdit ? "Simpan perubahan" : "Simpan aturan"}
                </>
              )}
            </button>
          </div>
        </footer>
      </form>
  );
}
