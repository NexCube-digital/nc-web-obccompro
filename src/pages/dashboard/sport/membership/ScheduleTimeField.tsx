import { useState } from "react";
import { ChevronDown, ChevronUp, Clock3 } from "lucide-react";

const timeToMinutes = (time: string) => {
  if (!time) return -1;
  if (time === "24:00") return 24 * 60;
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

const timeOptions = Array.from(
  { length: 25 },
  (_, hour) => `${String(hour).padStart(2, "0")}:00`,
);

interface ScheduleTimeFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  minimumTime?: string;
  blockedRanges?: Array<{ startTime: string; endTime: string }>;
}

export default function ScheduleTimeField({
  label,
  value,
  onChange,
  minimumTime,
  blockedRanges = [],
}: ScheduleTimeFieldProps) {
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
        <span className="flex items-center gap-2">
          <Clock3 size={15} className="text-obc-green" />
          <span className="font-heading text-[13px] tabular-nums">{value || "Pilih waktu"}</span>
        </span>
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>
      {open && (
        <div className="mt-2 space-y-2 rounded-lg border border-obc-border bg-[#FDFCF7] p-3">
          {periods.map((period) => period.items.length > 0 && (
            <div key={period.label}>
              <span className={`mb-1.5 inline-flex h-6 items-center rounded-md px-2 text-[9px] font-bold uppercase tracking-wide ${period.style}`}>
                {period.label}
              </span>
              <div className="grid grid-cols-4 gap-2">
                {period.items.map((time) => {
                  const selected = value === time;
                  const timeMinutes = timeToMinutes(time);
                  const isBeforeMinimum = Boolean(minimumTime && timeMinutes <= timeToMinutes(minimumTime));
                  const blockedBySchedule = label.includes("mulai")
                    ? blockedRanges.some((range) => {
                        const rangeStart = timeToMinutes(range.startTime);
                        const rangeEnd = timeToMinutes(range.endTime);
                        return timeMinutes >= rangeStart && timeMinutes < rangeEnd;
                      })
                    : Boolean(minimumTime && blockedRanges.some((range) => {
                        const rangeStart = timeToMinutes(range.startTime);
                        const rangeEnd = timeToMinutes(range.endTime);
                        const candidateStart = timeToMinutes(minimumTime);
                        const candidateEnd = timeMinutes;
                        return candidateStart < rangeEnd && candidateEnd > rangeStart;
                      }));
                  const disabled = isBeforeMinimum || blockedBySchedule;

                  return (
                    <label
                      key={time}
                      className={`relative flex h-10 cursor-pointer items-center justify-center rounded-md border px-2 text-[12px] font-semibold tabular-nums transition-all ${disabled ? "cursor-not-allowed border-obc-border bg-[#F1F1ED] text-obc-muted/45" : selected ? "border-obc-green bg-[#E9F4D6] text-obc-green shadow-[0_0_0_1px_rgba(154,173,62,0.12)]" : "border-obc-border bg-white text-obc-muted hover:border-obc-green/60 hover:bg-[#FAFCF5] hover:text-obc-charcoal"}`}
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
