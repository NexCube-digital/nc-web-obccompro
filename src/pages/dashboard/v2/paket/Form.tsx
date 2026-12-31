import { useEffect, useState, type FormEvent } from "react";
import {
  CalendarDays,
  CircleDollarSign,
  LoaderCircle,
  Package,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import FormGuidelines from "../../../../components/ui/FormGuidelines";
import ThemedSelect from "../../components/common/ThemedSelect";
import IndonesianCurrencyInput from "../../components/common/IndonesianCurrencyInput";
import { courtService, type CourtResource } from "../../services/sport/courtService";
import type {
  PricingPackage,
  PricingPackageUpdateInput,
  SportType,
} from "../../services/sport/SportService";

type Props = {
  item: PricingPackage | null;
  onClose: () => void;
  onSave: (payload: PricingPackageUpdateInput) => Promise<void>;
};

const sports: SportType[] = [
  "futsal",
  "badminton",
  "basketball",
  "volleyball",
  "pickleball",
  "tennis",
  "billiard",
  "swimming",
  "event",
  "other",
];
const inputClass =
  "mt-1 h-11 w-full rounded-lg border border-obc-border bg-[#FDFCF7] px-3 text-[13px] text-obc-charcoal outline-none transition-colors focus:border-obc-green focus:bg-white focus:ring-2 focus:ring-[#CDF178]";
const labelClass = "block text-[11px] font-semibold text-obc-charcoal";
const timeOptions = Array.from({ length: 25 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);

const inferMizoneSchedule = (item: PricingPackage | null) => {
  if (!item) return null;
  const text = `${item.name} ${item.description ?? ""}`;
  const dayMatch = /\bweekday\b/i.test(text) ? "weekday" : /\bweekend\b/i.test(text) ? "weekend" : null;
  const timeMatch = text.match(/(\d{2})[.:](\d{2})\s*[-–]\s*(\d{2})[.:](\d{2})/);
  if (!dayMatch || !timeMatch) return null;
  return {
    dayOption: dayMatch as "weekday" | "weekend",
    startTime: `${timeMatch[1]}:${timeMatch[2]}`,
    endTime: `${timeMatch[3]}:${timeMatch[4]}`,
  };
};

export default function PaketForm({ item, onClose, onSave }: Props) {
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [sportType, setSportType] = useState<SportType | "">(
    item?.sportType ?? "",
  );
  const inferredSchedule = inferMizoneSchedule(item);
  const [dayOption, setDayOption] = useState<"no_preference" | "weekday" | "weekend">(
    item?.dayOption && item.dayOption !== "no_preference"
      ? item.dayOption
      : inferredSchedule?.dayOption ?? "no_preference",
  );
  const [startTime, setStartTime] = useState(item?.startTime ?? inferredSchedule?.startTime ?? "");
  const [endTime, setEndTime] = useState(item?.endTime ?? inferredSchedule?.endTime ?? "");
  const [resourceId, setResourceId] = useState(item?.resource?.id ?? "");
  const [resources, setResources] = useState<CourtResource[]>([]);
  const [durationHours, setDurationHours] = useState(
    String(item ? item.durationMinutes / 60 : 1),
  );
  const [packagePrice, setPackagePrice] = useState(String(item?.packagePrice ?? ""));
  const [discountPercent, setDiscountPercent] = useState(
    item?.discountPercent == null ? "" : String(item.discountPercent),
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    courtService.getResources("obc-sport")
      .then(setResources)
      .catch(() => setResources([]));
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if ((startTime && !endTime) || (!startTime && endTime)) {
      toast.error("Jam mulai dan jam selesai harus diisi bersamaan.");
      return;
    }
    const timeToMinutes = (time: string) => {
      if (time === "24:00") return 1440;
      const [hours, minutes] = time.split(":").map(Number);
      return hours * 60 + minutes;
    };
    const hasTimeRange = Boolean(startTime && endTime);
    const rangeDuration = hasTimeRange ? timeToMinutes(endTime) - timeToMinutes(startTime) : 0;
    if (hasTimeRange && rangeDuration <= 0) {
      toast.error("Jam selesai harus lebih besar dari jam mulai.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        ...(resourceId ? { resourceId } : {}),
        ...(sportType ? { sportType } : {}),
        dayOption,
        startTime: startTime || null,
        endTime: endTime || null,
        durationMinutes: hasTimeRange ? rangeDuration : Math.round(Number(durationHours) * 60),
        packagePrice: Number(packagePrice),
        ...(discountPercent !== ""
          ? { discountPercent: Number(discountPercent) }
          : {}),
      });
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal memperbarui paket durasi.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="paket-form-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-obc-border bg-white shadow-2xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-obc-border bg-[#FDFCF7] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green">
              <Package size={19} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-obc-green">
                Katalog paket durasi / {item ? "Edit" : "Tambah"}
              </p>
              <h2
                id="paket-form-title"
                className="mt-1 truncate font-heading text-lg font-bold text-obc-charcoal"
              >
                {name || (item ? "Ubah paket durasi" : "Paket durasi baru")}
              </h2>
              <p className="mt-0.5 text-[11px] text-obc-muted">
                Atur durasi, cakupan olahraga, dan harga paket.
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
        <div className="flex justify-end border-b border-obc-border px-5 py-3 sm:px-6"><FormGuidelines sections={[{ title: "Paket durasi", items: ["Nama paket wajib diisi dan minimal 3 karakter.", "Deskripsi harus menjelaskan cakupan paket secara ringkas.", "Pilih jenis olahraga tertentu atau Semua olahraga bila paket berlaku umum."] }, { title: "Durasi dan harga", items: ["Durasi dan harga harus sesuai satuan serta kebijakan fasilitas.", "Perubahan paket dapat memengaruhi pemesanan berikutnya; periksa nilainya sebelum menyimpan."] }]} /></div>
        <div className="overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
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
                  label="Jenis olahraga"
                  value={sportType || "__all__"}
                  options={[{ value: "__all__", label: "Semua olahraga" }, ...sports.map((sport) => ({ value: sport, label: sport.replaceAll("_", " ") }))]}
                  onValueChange={(value) => setSportType(value === "__all__" ? "" : value as SportType)}
                  className="mt-1 h-11 w-full text-[13px]"
                />
              </label>
              <label className={labelClass}>
                Berlaku pada
                <ThemedSelect
                  label="Berlaku pada"
                  value={dayOption}
                  options={[
                    { value: "no_preference", label: "Semua hari" },
                    { value: "weekday", label: "Weekday" },
                    { value: "weekend", label: "Weekend" },
                  ]}
                  onValueChange={(value) => setDayOption(value as typeof dayOption)}
                  className="mt-1 h-11 w-full text-[13px]"
                />
              </label>
              <label className={labelClass}>
                Lapangan
                <ThemedSelect
                  label="Lapangan"
                  value={resourceId || "__all__"}
                  options={[{ value: "__all__", label: "Semua lapang" }, ...resources.map((resource) => ({ value: resource.id, label: resource.name }))]}
                  onValueChange={(value) => setResourceId(value === "__all__" ? "" : value)}
                  className="mt-1 h-11 w-full text-[13px]"
                />
              </label>
              <div className={`${labelClass} grid grid-cols-[1fr_1fr_auto] items-end gap-2`}>
                <label>
                  Jam mulai
                  <ThemedSelect
                    label="Jam mulai"
                    value={startTime || "__none__"}
                    options={[{ value: "__none__", label: "Tidak ditentukan" }, ...timeOptions.filter((time) => time !== "24:00").map((time) => ({ value: time, label: time }))]}
                    onValueChange={(value) => setStartTime(value === "__none__" ? "" : value)}
                    className="mt-1 h-11 w-full text-[13px]"
                  />
                </label>
                <label>
                  Jam selesai
                  <ThemedSelect
                    label="Jam selesai"
                    value={endTime || "__none__"}
                    options={[{ value: "__none__", label: "Tidak ditentukan" }, ...timeOptions.map((time) => ({ value: time, label: time }))]}
                    onValueChange={(value) => setEndTime(value === "__none__" ? "" : value)}
                    className="mt-1 h-11 w-full text-[13px]"
                  />
                </label>
                {(startTime || endTime) && (
                  <button
                    type="button"
                    onClick={() => { setStartTime(""); setEndTime(""); }}
                    className="h-11 rounded-lg border border-obc-border px-3 text-[11px] font-semibold text-obc-muted hover:border-obc-red hover:text-obc-red"
                  >
                    Hapus
                  </button>
                )}
              </div>
              {!startTime && !endTime && (
                <label className={`${labelClass} sm:col-span-2`}>
                  Durasi paket (jam)
                  <input
                    className={`${inputClass} appearance-none`}
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={durationHours}
                    onChange={(event) => setDurationHours(event.target.value)}
                    required
                  />
                </label>
              )}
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
                  onChange={(event) => setDiscountPercent(event.target.value)}
                />
              </label>
            </div>
          </section>
          <div className="mt-5 flex items-center gap-2 rounded-lg bg-[#F3F8E8] p-3 text-[11px] text-obc-muted">
            <CalendarDays size={15} className="shrink-0 text-obc-green" />
            <span>
              Durasi paket berlaku untuk sesi booking sesuai olahraga yang
              dipilih.
            </span>
          </div>
        </div>
        <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-obc-border bg-[#FDFCF7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-[10px] text-obc-muted">
            Periksa durasi dan harga sebelum menyimpan.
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
                  Simpan perubahan
                </>
              )}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}
