import { useEffect, useState, type FormEvent } from "react";
import {
  CalendarDays,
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
import {
  PricingRuleConflictTable,
  ScheduleTimePicker,
  toMinutes,
} from "./PricingEditFormParts";
import type {
  PricingPackage,
  PricingPackageUpdateInput,
  PricingRule,
  PricingRuleCreateInput,
  PricingRuleUpdateInput,
  SportType,
} from "../../services/sport/SportService";

type PricingItem = PricingRule | PricingPackage;
type Props = {
  item: PricingItem | null;
  rules?: PricingRule[];
  resources?: Array<{ id: string; name: string; sportTypes?: SportType[] }>;
  rateUnitLabel?: "jam" | "2 jam";
  onClose: () => void;
  onSave: (
    payload: PricingRuleCreateInput | PricingRuleUpdateInput | PricingPackageUpdateInput,
  ) => Promise<void>;
};

const sports: SportType[] = sportOptions.map((option) => option.value);
const inputClass =
  "mt-1 h-11 w-full rounded-lg border border-obc-border bg-[#FDFCF7] px-3 text-[13px] text-obc-charcoal outline-none transition-colors focus:border-obc-green focus:bg-white focus:ring-2 focus:ring-[#CDF178]";
const labelClass = "block text-[11px] font-semibold text-obc-charcoal";
export default function PricingEditForm({
  item,
  rules = [],
  resources = [],
  rateUnitLabel = "jam",
  onClose,
  onSave,
}: Props) {
  const isRule = item ? "dayType" in item : true;
  const minimumBookingHours = rateUnitLabel === "2 jam" ? 2 : 1;
  const [resourceId, setResourceId] = useState(
    item && "resource" in item ? item.resource?.id ?? "" : "",
  );
  const [dayType, setDayType] = useState<PricingRule["dayType"]>(
    isRule && item && "dayType" in item ? item.dayType : "weekday",
  );
  const [tierStart, setTierStart] = useState(
    isRule && item && "tierStartTime" in item ? item.tierStartTime : "08:00",
  );
  const [tierEnd, setTierEnd] = useState(isRule && item && "tierEndTime" in item ? item.tierEndTime : "09:00");
  const [pricePerHour, setPricePerHour] = useState(
    isRule && item && "pricePerHour" in item ? String(item.pricePerHour) : "",
  );
  const [minimumBookingDuration, setMinimumBookingDuration] = useState(() =>
    isRule
      ? String(Math.max(minimumBookingHours, (item && "minDurationMinutes" in item ? item.minDurationMinutes ?? 0 : 0) / 60))
      : String(minimumBookingHours),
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
  const [selectedSportTypes, setSelectedSportTypes] = useState<SportType[]>(
    item && "sportTypes" in item && item.sportTypes?.length
      ? item.sportTypes
      : item && "resource" in item
        ? resources.find((resource) => resource.id === item.resource?.id)?.sportTypes ?? []
        : [],
  );
  const [saving, setSaving] = useState(false);
  const selectedResourceSportTypes =
    resources.find((resource) => resource.id === resourceId)?.sportTypes ?? [];
  const visibleRules = rules
    .filter((rule) =>
      resourceId
        ? !rule.resource || rule.resource.id === resourceId
        : !rule.resource,
    )
    .sort((first, second) =>
      first.dayType.localeCompare(second.dayType) ||
      first.tierStartTime.localeCompare(second.tierStartTime),
    );
  const conflictingRules = visibleRules.filter((rule) => {
    const sameResource = resourceId
      ? rule.resource?.id === resourceId
      : !rule.resource;
    return (
      rule.status === "active" &&
      sameResource &&
      rule.id !== item?.id &&
      rule.dayType === dayType &&
      toMinutes(tierStart) < toMinutes(rule.tierEndTime) &&
      toMinutes(rule.tierStartTime) < toMinutes(tierEnd)
    );
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (conflictingRules.length > 0) {
      toast.error("Jadwal harga bertumpang tindih dengan aturan aktif di lapang ini.");
      return;
    }
    setSaving(true);
    try {
      const payload: PricingRuleUpdateInput | PricingPackageUpdateInput = isRule
        ? {
            resourceId: resourceId || null,
            sportTypes: selectedSportTypes,
            dayType,
            tierStart,
            tierEnd,
            pricePerHour: Number(pricePerHour),
            minDurationMinutes: Math.max(
              minimumBookingHours * 60,
              Math.round(Number(minimumBookingDuration) * 60),
            ),
            priority: item && "priority" in item ? item.priority : 0,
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
          : "Gagal memperbarui item harga.",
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
                Katalog harga / Edit
              </p>
              <h2
                id="pricing-edit-title"
                className="mt-1 truncate font-heading text-lg font-bold text-obc-charcoal"
              >
                {isRule
                  ? `Aturan tarif per ${rateUnitLabel}`
                  : name || "Paket durasi"}
              </h2>
              <p className="mt-0.5 text-[11px] text-obc-muted">
                Perbarui detail penerapan dan nominal harga.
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
                        value={resourceId || ""}
                        placeholder="Pilih lapangan"
                        options={resources.map((resource) => ({ value: resource.id, label: resource.name }))}
                        onValueChange={(value) => {
                          setResourceId(value);
                          setSelectedSportTypes(resources.find((resource) => resource.id === value)?.sportTypes ?? []);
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
                      {sports.map((sport) => {
                        const selected = selectedSportTypes.includes(sport);
                        return (
                          <label key={sport} className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-[11px] capitalize transition-colors ${selected ? "border-[#9AAD3E] bg-[#F3F8E8] font-semibold text-obc-green" : "border-obc-border bg-[#FDFCF7] text-obc-muted hover:border-obc-green/50 hover:text-obc-charcoal"}`}>
                            <input type="checkbox" checked={selected} onChange={(event) => setSelectedSportTypes((current) => event.target.checked ? [...current, sport] : current.filter((value) => value !== sport))} className="size-4 accent-obc-green" />
                            {sport.replaceAll("_", " ")}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                  <PricingRuleConflictTable
                    rules={visibleRules}
                    conflictingRules={conflictingRules}
                    resourceId={resourceId}
                    resourceSportTypes={selectedResourceSportTypes}
                  />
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
                </div>
              </section>
              <section className="mt-6">
                <h3 className="flex items-center gap-2 font-heading text-[13px] font-semibold text-obc-charcoal">
                  <CircleDollarSign size={15} className="text-obc-green" />
                  Tarif per {rateUnitLabel}
                </h3>
                <div className="mt-3 grid gap-4 border-t border-obc-border pt-4 sm:grid-cols-2">
                  <label className={labelClass}>
                    Tarif per {rateUnitLabel} (Rp)
                    <IndonesianCurrencyInput
                      className={inputClass}
                      value={pricePerHour}
                      onValueChange={setPricePerHour}
                      required
                    />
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
                          label: sport.replaceAll("_", " "),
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
              disabled={saving || conflictingRules.length > 0}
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
                  Simpan perubahan
                </>
              )}
            </button>
          </div>
        </footer>
      </form>
  );
}
