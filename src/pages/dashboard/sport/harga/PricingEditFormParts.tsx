import { useState } from "react";
import { ChevronDown, ChevronUp, Clock3 } from "lucide-react";
import type { PricingRule, SportType } from "../../services/sport/SportService";
import { sportOptions } from "../../services/sport/courtService";
import { formatIdr } from "../../../../utils/formatters";

const timeOptions = Array.from(
  { length: 25 },
  (_, hour) => `${String(hour).padStart(2, "0")}:00`,
);

export const dayLabels: Record<PricingRule["dayType"], string> = {
  weekday: "Hari kerja",
  weekend: "Akhir pekan",
  holiday: "Hari libur",
};

export const toMinutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

const getSportLabel = (sport: SportType) =>
  sportOptions.find((option) => option.value === sport)?.label ??
  sport.replaceAll("_", " ");

const formatRuleSports = (rule: PricingRule, resourceSportTypes: SportType[]) => {
  const ruleSports = rule.sportTypes?.length
    ? rule.sportTypes
    : resourceSportTypes;
  const applicableSports = resourceSportTypes.length
    ? ruleSports.filter((sport) => resourceSportTypes.includes(sport))
    : ruleSports;

  if (applicableSports.length) {
    return applicableSports.map(getSportLabel).join(", ");
  }

  return rule.sportTypes?.length ? "Tidak sesuai dengan lapang" : "Semua olahraga";
};

type ScheduleTimePickerProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  minimumTime?: string;
};

export function ScheduleTimePicker({
  label,
  value,
  onChange,
  minimumTime,
}: ScheduleTimePickerProps) {
  const [open, setOpen] = useState(false);
  const options = label.includes("selesai")
    ? timeOptions
    : timeOptions.filter((time) => time !== "24:00");
  const periods = [
    {
      label: "Pagi",
      style: "bg-[#FBF0D3] text-[#8A6100]",
      items: options.filter((time) => Number(time.slice(0, 2)) < 12),
    },
    {
      label: "Siang",
      style: "bg-[#EAF4F0] text-[#296049]",
      items: options.filter((time) => {
        const hour = Number(time.slice(0, 2));
        return hour >= 12 && hour < 17;
      }),
    },
    {
      label: "Malam",
      style: "bg-[#EEEAF7] text-[#5B4B7A]",
      items: options.filter((time) => Number(time.slice(0, 2)) >= 17),
    },
  ];

  return (
    <fieldset>
      <legend className="text-[11px] font-bold uppercase tracking-wide text-obc-charcoal">
        {label}
      </legend>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`mt-2 flex h-11 w-full items-center justify-between rounded-lg border px-3 text-[12px] font-semibold transition-colors ${open ? "border-obc-green bg-[#F3F8E8] text-obc-charcoal" : "border-obc-border bg-white text-obc-muted hover:border-obc-green/60 hover:text-obc-charcoal"}`}
      >
        <span className="flex items-center gap-2">
          <Clock3 size={15} className="text-obc-green" />
          <span className="font-heading text-[13px] tabular-nums">
            {value || "Pilih waktu"}
          </span>
        </span>
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>
      {open && (
        <div className="mt-2 space-y-2 rounded-lg border border-obc-border bg-[#FDFCF7] p-3">
          {periods.map((period) =>
            period.items.length > 0 ? (
              <div key={period.label}>
                <span
                  className={`mb-1.5 inline-flex h-6 items-center rounded-md px-2 text-[9px] font-bold uppercase tracking-wide ${period.style}`}
                >
                  {period.label}
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {period.items.map((time) => {
                    const selected = value === time;
                    const disabled = Boolean(minimumTime && time <= minimumTime);
                    const className = disabled
                      ? "cursor-not-allowed border-obc-border bg-[#F1F1ED] text-obc-muted/45"
                      : selected
                        ? "border-obc-green bg-[#E9F4D6] text-obc-green shadow-[0_0_0_1px_rgba(154,173,62,0.12)]"
                        : "border-obc-border bg-white text-obc-muted hover:border-obc-green/60 hover:bg-[#FAFCF5] hover:text-obc-charcoal";

                    return (
                      <label
                        key={time}
                        className={`relative flex h-10 cursor-pointer items-center justify-center rounded-md border px-2 text-[12px] font-semibold tabular-nums transition-all ${className}`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          disabled={disabled}
                          onChange={(event) => {
                            if (event.target.checked) {
                              onChange(time);
                              setOpen(false);
                            } else if (selected) {
                              onChange("");
                            }
                          }}
                          className="sr-only"
                        />
                        {time}
                        {selected && (
                          <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-obc-green" />
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null,
          )}
        </div>
      )}
    </fieldset>
  );
}

type PricingRuleConflictTableProps = {
  rules: PricingRule[];
  conflictingRules: PricingRule[];
  resourceId: string;
  resourceSportTypes: SportType[];
  rateUnitLabel?: "jam" | "2 jam";
};

export function PricingRuleConflictTable({
  rules,
  conflictingRules,
  resourceId,
  resourceSportTypes,
  rateUnitLabel = "jam",
}: PricingRuleConflictTableProps) {
  const conflictingIds = new Set(conflictingRules.map((rule) => rule.id));

  return (
    <section className="sm:col-span-2 overflow-hidden rounded-lg border border-obc-border">
      <header className="border-b border-obc-border bg-[#FDFCF7] px-3 py-2.5">
        <h4 className="text-[12px] font-semibold text-obc-charcoal">
          Harga yang sudah ada
        </h4>
        <p className="mt-0.5 text-[10px] text-obc-muted">
          {resourceId
            ? "Aturan lapang ini dan aturan umum yang berlaku."
            : "Aturan harga umum untuk semua lapang."}
        </p>
      </header>
      {conflictingRules.length > 0 && (
        <p
          className="border-b border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700"
          role="alert"
        >
          Bentrok dengan {conflictingRules.length} aturan aktif pada hari,
          olahraga, dan rentang waktu yang beririsan. Ubah hari, olahraga, atau
          jam sebelum menyimpan.
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-[11px]">
          <thead className="bg-white text-[10px] uppercase text-obc-muted">
            <tr>
              <th className="px-3 py-2">Hari</th>
              <th className="px-3 py-2">Jam</th>
              <th className="px-3 py-2">Olahraga</th>
              <th className="px-3 py-2">Tarif / {rateUnitLabel}</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {rules.length > 0 ? (
              rules.map((rule) => {
                const isConflict = conflictingIds.has(rule.id);

                return (
                  <tr
                    key={rule.id}
                    className={`border-t border-obc-border ${isConflict ? "bg-red-50" : "bg-white"}`}
                  >
                    <td className="px-3 py-2 font-medium text-obc-charcoal">
                      {dayLabels[rule.dayType]}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums text-obc-charcoal">
                      {rule.tierStartTime}–{rule.tierEndTime}
                    </td>
                    <td className="px-3 py-2 text-obc-charcoal">
                      {formatRuleSports(rule, resourceSportTypes)}
                      {!rule.resource && (
                        <span className="ml-1 text-obc-muted">(umum)</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-semibold text-obc-charcoal">
                      {formatIdr(rule.pricePerHour)}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`font-semibold ${rule.status === "active" ? "text-obc-green" : "text-obc-muted"}`}
                      >
                        {rule.status === "active" ? "Aktif" : "Nonaktif"}
                      </span>
                      {isConflict && (
                        <span className="ml-1 text-red-700">· Bentrok</span>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5} className="px-3 py-4 text-center text-obc-muted">
                  Belum ada aturan harga.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
