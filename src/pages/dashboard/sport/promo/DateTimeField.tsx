import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
} from "lucide-react";
import { DayPicker } from "react-day-picker";
import { id } from "date-fns/locale";
import "react-day-picker/style.css";
import ThemedSelect from "../../components/common/ThemedSelect";
import { toLocalDateKey } from "../../../../utils/formatters";

const labelClass = "block text-[11px] font-semibold text-obc-charcoal";
const monthOptions = Array.from({ length: 12 }, (_, month) => ({
  value: String(month),
  label: new Intl.DateTimeFormat("id-ID", { month: "long" }).format(
    new Date(2024, month, 1),
  ),
}));
const timeOptions = Array.from({ length: 48 }, (_, index) => {
  const hour = String(Math.floor(index / 2)).padStart(2, "0");
  const minute = index % 2 === 0 ? "00" : "30";
  const value = `${hour}:${minute}`;
  return { value, label: value };
});

type Props = {
  label: string;
  date: string;
  time: string;
  minDate?: string;
  onDateChange: (date: string) => void;
  onTimeChange: (time: string) => void;
};

export default function PromoDateTimeField({
  label,
  date,
  time,
  minDate,
  onDateChange,
  onTimeChange,
}: Props) {
  const pickerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() =>
    date ? new Date(`${date}T00:00:00`) : new Date(),
  );
  const selectedDate = date ? new Date(`${date}T00:00:00`) : undefined;
  const minDateValue = minDate ? new Date(`${minDate}T00:00:00`) : undefined;
  const yearOptions = Array.from({ length: 11 }, (_, index) => {
    const year = visibleMonth.getFullYear() - 5 + index;
    return { value: String(year), label: String(year) };
  });
  const availableTimeOptions = timeOptions.some(
    (option) => option.value === time,
  )
    ? timeOptions
    : [...timeOptions, { value: time, label: time }].sort((a, b) =>
        a.value.localeCompare(b.value),
      );
  const displayDate = selectedDate
    ? selectedDate.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Pilih tanggal";

  useEffect(() => {
    if (!isOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!(event.target instanceof Element)) return;
      if (
        pickerRef.current?.contains(event.target) ||
        event.target.closest("[data-radix-popper-content-wrapper]")
      )
        return;
      setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  const toggleCalendar = () => {
    if (!isOpen) setVisibleMonth(selectedDate ?? minDateValue ?? new Date());
    setIsOpen((open) => !open);
  };

  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_112px] sm:items-end">
      <div className="min-w-0">
        <span className={labelClass}>{label} - tanggal</span>
        <div ref={pickerRef} className="relative mt-1">
          <button
            type="button"
            aria-label={`Pilih tanggal ${label.toLowerCase()}`}
            aria-expanded={isOpen}
            onClick={toggleCalendar}
            className={`flex h-11 w-full min-w-0 items-center gap-2.5 rounded-lg border bg-white px-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#CDF178] ${isOpen ? "border-obc-green" : "border-obc-border hover:border-obc-green"}`}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green">
              <CalendarDays size={16} />
            </span>
            <span
              className={`min-w-0 flex-1 truncate text-[12px] font-medium ${selectedDate ? "text-obc-charcoal" : "text-obc-muted"}`}
            >
              {displayDate}
            </span>
            <ChevronDown
              size={15}
              className={`shrink-0 text-obc-green transition-transform ${isOpen ? "rotate-180" : ""}`}
            />
          </button>
          {isOpen && (
            <div className="absolute left-0 top-full z-80 mt-2 w-[min(340px,calc(100vw-3rem))] rounded-xl border border-obc-border bg-white p-3 shadow-[0_12px_35px_rgba(31,49,32,0.16)] sm:p-4">
              <div className="mb-2 grid grid-cols-[32px_minmax(0,1fr)_minmax(0,0.8fr)_32px] items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Bulan sebelumnya"
                  onClick={() =>
                    setVisibleMonth(
                      (month) =>
                        new Date(month.getFullYear(), month.getMonth() - 1, 1),
                    )
                  }
                  className="grid size-8 place-items-center rounded-lg border border-obc-border text-obc-muted transition-colors hover:border-obc-green hover:bg-obc-ivory hover:text-obc-green"
                >
                  <ChevronLeft size={15} />
                </button>
                <ThemedSelect
                  label={`Bulan ${label.toLowerCase()}`}
                  value={String(visibleMonth.getMonth())}
                  options={monthOptions}
                  onValueChange={(month) =>
                    setVisibleMonth(
                      (current) =>
                        new Date(current.getFullYear(), Number(month), 1),
                    )
                  }
                  capitalize
                  className="h-8 px-2 text-[11px]"
                />
                <ThemedSelect
                  label={`Tahun ${label.toLowerCase()}`}
                  value={String(visibleMonth.getFullYear())}
                  options={yearOptions}
                  onValueChange={(year) =>
                    setVisibleMonth(
                      (current) => new Date(Number(year), current.getMonth(), 1),
                    )
                  }
                  className="h-8 px-2 text-[11px]"
                />
                <button
                  type="button"
                  aria-label="Bulan berikutnya"
                  onClick={() =>
                    setVisibleMonth(
                      (month) =>
                        new Date(month.getFullYear(), month.getMonth() + 1, 1),
                    )
                  }
                  className="grid size-8 place-items-center rounded-lg border border-obc-border text-obc-muted transition-colors hover:border-obc-green hover:bg-obc-ivory hover:text-obc-green"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
              <DayPicker
                mode="single"
                selected={selectedDate}
                onSelect={(nextDate) => {
                  if (nextDate) {
                    onDateChange(toLocalDateKey(nextDate));
                    setIsOpen(false);
                  }
                }}
                month={visibleMonth}
                onMonthChange={setVisibleMonth}
                locale={id}
                weekStartsOn={1}
                hideNavigation
                showOutsideDays
                disabled={minDateValue ? { before: minDateValue } : undefined}
                className="w-full"
                style={
                  {
                    "--rdp-accent-color": "#1F3320",
                    "--rdp-accent-background-color": "#E7F5D0",
                    "--rdp-day-height": "36px",
                    "--rdp-day-width": "34px",
                    "--rdp-day_button-border-radius": "0.5rem",
                    "--rdp-day_button-height": "31px",
                    "--rdp-day_button-width": "31px",
                  } as CSSProperties
                }
                classNames={{
                  root: "w-full",
                  months: "w-full",
                  month: "w-full",
                  month_caption: "sr-only",
                  caption_label: "sr-only",
                  month_grid: "w-full border-collapse",
                  weekdays: "grid grid-cols-7",
                  weekday:
                    "py-2 text-center text-[10px] font-semibold uppercase text-obc-muted",
                  weeks: "grid gap-y-1",
                  week: "grid grid-cols-7",
                  day: "grid place-items-center p-0",
                  day_button:
                    "grid size-9 place-items-center rounded-lg text-[12px] text-inherit transition-colors hover:bg-obc-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-obc-green",
                  selected:
                    "rounded-lg !bg-obc-green !font-bold !text-white [&>button]:!bg-obc-green [&>button]:!text-white [&>button:hover]:!bg-obc-green-hover",
                  today:
                    "rounded-lg font-bold text-obc-green ring-1 ring-inset ring-obc-green/70",
                  outside: "text-obc-muted/40",
                  disabled: "cursor-not-allowed opacity-35",
                }}
              />
              <div className="mt-2 flex items-center justify-between border-t border-obc-border pt-2">
                <span className="text-[10px] text-obc-muted">
                  Pilih tanggal {label.toLowerCase()}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const today = new Date();
                    if (minDateValue && today < minDateValue) return;
                    onDateChange(toLocalDateKey(today));
                    setVisibleMonth(today);
                    setIsOpen(false);
                  }}
                  className="rounded-lg px-3 py-2 text-[11px] font-semibold text-obc-green transition-colors hover:bg-obc-ivory"
                >
                  Hari ini
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      <label className="block min-w-0">
        <span className="flex items-center gap-1 text-[11px] font-semibold text-obc-charcoal">
          <Clock3 size={13} className="text-obc-green" />
          Jam
        </span>
        <ThemedSelect
          label={`Jam ${label.toLowerCase()}`}
          value={time}
          options={availableTimeOptions}
          onValueChange={onTimeChange}
          className="mt-1 h-11 w-full text-[13px]"
        />
      </label>
    </div>
  );
}