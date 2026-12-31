import { useState, type FormEvent } from "react";
import {
  CalendarDays,
  CircleDollarSign,
  LoaderCircle,
  Package,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import FormGuidelines from "../../../../components/ui/FormGuidelines";
import ThemedSelect from "../../components/common/ThemedSelect";
import type {
  MembershipPackage,
  MembershipPackageUpdateInput,
  MembershipSchedule,
  SportType,
} from "../../services/sport/SportService";
import MembershipScheduleEditor, { type ScheduleDraft } from "./MembershipScheduleEditor";

type Props = {
  item: MembershipPackage | null;
  onClose: () => void;
  onSave: (payload: MembershipPackageUpdateInput) => Promise<void>;
};

const sports: SportType[] = [
  "futsal",
  "badminton",
  "basketball",
  "volleyball",
  "pickleball",
  "tennis",
  "billiard",
  "sepakbola",
];
const inputClass =
  "mt-1 h-11 w-full rounded-lg border border-obc-border bg-[#FDFCF7] px-3 text-[13px] text-obc-charcoal outline-none transition-colors focus:border-obc-green focus:bg-white focus:ring-2 focus:ring-[#CDF178]";
const labelClass = "block text-[11px] font-semibold text-obc-charcoal";

const timeToMinutes = (time: string) => {
  if (!time) return -1;
  if (time === "24:00") return 24 * 60;
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

export default function MembershipForm({ item, onClose, onSave }: Props) {
  const [name, setName] = useState(item?.name ?? "");
  const [nameEn, setNameEn] = useState(item?.nameEn ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [descriptionEn, setDescriptionEn] = useState(item?.descriptionEn ?? "");
  const [sportTypes, setSportTypes] = useState<SportType[]>(
    item?.sportTypes?.length
      ? item.sportTypes
      : item?.sportType
        ? [item.sportType]
        : [],
  );
  const [dayOption, setDayOption] = useState<"no_preference" | "weekday" | "weekend">(item?.dayOption ?? "no_preference");
  const [equipmentOption, setEquipmentOption] = useState<"no_preference" | "with_equipment" | "without_equipment" | "bundling_mizone">(
    item?.equipmentOption && item.equipmentOption !== "no_preference"
      ? item.equipmentOption
      : "without_equipment",
  );
  const [totalSessions, setTotalSessions] = useState(String(item?.totalSessions ?? 4));
  const [validityDays, setValidityDays] = useState(String(item?.validityDays ?? 30));
  const [schedules, setSchedules] = useState<ScheduleDraft[]>(
    item?.schedules?.length
      ? item.schedules.map((schedule) => ({
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          originalPrice: String(schedule.originalPrice),
          discountPercent: "20",
        }))
      : [{
          startTime: item?.startTime ?? "",
          endTime: item?.endTime ?? "",
          originalPrice: String(item?.originalPrice ?? 300000),
          discountPercent: "20",
        }],
  );
  const [saving, setSaving] = useState(false);
  const [schedulesExpanded, setSchedulesExpanded] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    for (let index = 0; index < schedules.length; index += 1) {
      const schedule = schedules[index];
      if (!schedule.startTime || !schedule.endTime) {
        toast.error("Jam mulai dan jam selesai pada setiap jadwal wajib diisi.");
        return;
      }
      if (schedule.endTime <= schedule.startTime) {
        toast.error("Jam selesai jadwal harus lebih besar dari jam mulai.");
        return;
      }
      for (let otherIndex = 0; otherIndex < schedules.length; otherIndex += 1) {
        if (index === otherIndex) continue;
        const other = schedules[otherIndex];
        if (!other.startTime || !other.endTime) continue;
        const overlaps = timeToMinutes(schedule.startTime) < timeToMinutes(other.endTime)
          && timeToMinutes(schedule.endTime) > timeToMinutes(other.startTime);
        if (overlaps) {
          toast.error(`Jadwal ${index + 1} bertabrakan dengan Jadwal ${otherIndex + 1}. Pilih rentang waktu yang berbeda.`);
          return;
        }
      }
      const scheduleOriginal = Number(schedule.originalPrice);
      if (!Number.isFinite(scheduleOriginal) || scheduleOriginal < 0) {
        toast.error("Harga normal pada jadwal tidak valid.");
        return;
      }
    }
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        nameEn: nameEn.trim(),
        description: description.trim(),
        descriptionEn: descriptionEn.trim(),
        ...(sportTypes.length ? { sportType: sportTypes[0], sportTypes } : { sportType: null, sportTypes: [] }),
        resourceId: null,
        dayOption,
        equipmentOption,
        startTime: schedules[0]?.startTime || null,
        endTime: schedules[0]?.endTime || null,
        totalSessions: Number(totalSessions),
        validityDays: Number(validityDays),
        originalPrice: Number(schedules[0]?.originalPrice ?? 0),
        memberPrice: (() => {
          const schedule = schedules[0];
          if (!schedule) return 0;
          const scheduleOriginal = Number(schedule.originalPrice);
          return Math.round(scheduleOriginal * 0.8);
        })(),
        discountPercent: 20,
        schedules: schedules.map((schedule) => {
          const scheduleOriginal = Number(schedule.originalPrice);
          return {
            startTime: schedule.startTime,
            endTime: schedule.endTime,
            originalPrice: scheduleOriginal,
            memberPrice: Math.round(scheduleOriginal * 0.8),
            discountPercent: 20,
          } satisfies MembershipSchedule;
        }),
      });
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal memperbarui paket membership.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      aria-labelledby="membership-form-title"
      className="mb-5 flex w-full flex-col overflow-hidden rounded-xl border border-obc-border bg-white shadow-[0_2px_12px_rgba(31,51,32,0.04)]"
    >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-obc-border bg-[#FDFCF7] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green">
              <Package size={19} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-obc-green">
                Katalog membership / Edit
              </p>
              <h2
                id="membership-form-title"
                className="mt-1 truncate font-heading text-lg font-bold text-obc-charcoal"
              >
                {name || item?.name || "Paket membership baru"}
              </h2>
              <p className="mt-0.5 text-[11px] text-obc-muted">
                Perbarui informasi paket, manfaat sesi, dan harga member.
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
        <div className="flex justify-end border-b border-obc-border px-5 py-3 sm:px-6"><FormGuidelines sections={[{ title: "Informasi membership", items: ["Nama paket wajib diisi dan sebaiknya membedakan level membership.", "Nama bahasa Inggris opsional; jika diisi, pastikan maknanya konsisten dengan nama utama.", "Deskripsi dan daftar manfaat harus sesuai fasilitas yang benar-benar diterima member."] }, { title: "Sesi dan harga", items: ["Atur jumlah sesi, masa berlaku, serta harga sesuai kebijakan membership.", "Pilih jenis olahraga yang tepat dan periksa kembali nilai sebelum menyimpan."] }]} /></div>
        <div className="overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
          <section>
            <h3 className="flex items-center gap-2 font-heading text-[13px] font-semibold text-obc-charcoal">
              <Package size={15} className="text-obc-green" />
              Informasi paket
            </h3>
            <div className="mt-3 grid gap-4 border-t border-obc-border pt-4 sm:grid-cols-2">
              <label className={labelClass}>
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
              <label className={labelClass}>
                Nama paket (English)
                <input
                  className={inputClass}
                  maxLength={255}
                  value={nameEn}
                  onChange={(event) => setNameEn(event.target.value)}
                />
              </label>
              <label className={labelClass}>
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
                Deskripsi (English)
                <textarea
                  className="mt-1 w-full rounded-lg border border-obc-border bg-[#FDFCF7] px-3 py-2.5 text-[13px] text-obc-charcoal outline-none transition-colors focus:border-obc-green focus:bg-white focus:ring-2 focus:ring-[#CDF178]"
                  rows={3}
                  maxLength={1000}
                  value={descriptionEn}
                  onChange={(event) => setDescriptionEn(event.target.value)}
                />
              </label>
            </div>
          </section>
          <section className="mt-6">
            <h3 className="flex items-center gap-2 font-heading text-[13px] font-semibold text-obc-charcoal">
              <Users size={15} className="text-obc-green" />
              Manfaat membership
            </h3>
            <div className="mt-3 grid gap-4 border-t border-obc-border pt-4 sm:grid-cols-2">
              <fieldset className="sm:col-span-2">
                <legend className="text-[12px] font-semibold text-obc-charcoal">Jenis olahraga</legend>
                <p className="mt-1 text-[11px] text-obc-muted">Pilih satu atau lebih jenis olahraga yang dicakup paket.</p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {sports.map((sport) => {
                    const selected = sportTypes.includes(sport);
                    return (
                      <label
                        key={sport}
                        className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-[12px] capitalize transition-colors ${selected ? "border-[#9AAD3E] bg-[#F3F8E8] font-semibold text-obc-green" : "border-obc-border bg-[#FDFCF7] text-obc-muted hover:border-obc-green/50 hover:text-obc-charcoal"}`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={(event) => {
                            setSportTypes((current) => event.target.checked
                              ? [...current, sport]
                              : current.filter((item) => item !== sport));
                          }}
                          className="size-4 accent-obc-green"
                        />
                        {sport.replaceAll("_", " ")}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <label className={labelClass}>
                Pilihan hari
                <ThemedSelect
                  label="Pilihan hari"
                  value={dayOption}
                  options={[
                    { value: "no_preference", label: "Tanpa pilihan" },
                    { value: "weekday", label: "Weekday" },
                    { value: "weekend", label: "Weekend" },
                  ]}
                  onValueChange={(value) => setDayOption(value as typeof dayOption)}
                  className="mt-1 h-11 w-full text-[13px]"
                />
              </label>
              <label className={labelClass}>
                Paket
                <ThemedSelect
                  label="Paket"
                  value={equipmentOption}
                  options={[
                    { value: "without_equipment", label: "Tanpa Alat" },
                    { value: "with_equipment", label: "Dengan Alat" },
                    { value: "bundling_mizone", label: "Bundling Mizone" },
                  ]}
                  onValueChange={(value) => setEquipmentOption(value as typeof equipmentOption)}
                  className="mt-1 h-11 w-full text-[13px]"
                />
              </label>
              <label className={labelClass}>
                Jumlah sesi
                <input
                  className={inputClass}
                  type="number"
                  min="1"
                  max="50"
                  step="1"
                  value={totalSessions}
                  onChange={(event) => setTotalSessions(event.target.value)}
                  required
                />
              </label>
              <label className={labelClass}>
                Masa berlaku (hari)
                <input
                  className={inputClass}
                  type="number"
                  min="1"
                  max="365"
                  step="1"
                  value={validityDays}
                  onChange={(event) => setValidityDays(event.target.value)}
                  required
                />
              </label>
            </div>
          </section>
          <MembershipScheduleEditor
            schedules={schedules}
            onSchedulesChange={setSchedules}
            expanded={schedulesExpanded}
            onExpandedChange={setSchedulesExpanded}
            inputClass={inputClass}
          />
          <section className="mt-6">
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#F3F8E8] p-3 text-[11px] text-obc-muted">
              <CalendarDays
                size={14}
                className="mt-0.5 shrink-0 text-obc-green"
              />
              <span>
                Paket berlaku selama{" "}
                <strong className="font-semibold text-obc-charcoal">
                  {validityDays || 0} hari
                </strong>{" "}
                dan mencakup{" "}
                <strong className="font-semibold text-obc-charcoal">
                  {totalSessions || 0} sesi
                </strong>
                .
              </span>
            </div>
          </section>
        </div>
        <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-obc-border bg-[#FDFCF7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-[10px] text-obc-muted">
            Harga member tidak boleh melebihi harga normal.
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
  );
}
