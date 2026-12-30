import { BadgePercent, ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import IndonesianCurrencyInput from "../../components/common/IndonesianCurrencyInput";
import ScheduleTimeField from "./ScheduleTimeField";

export type ScheduleDraft = {
  startTime: string;
  endTime: string;
  originalPrice: string;
  discountPercent: string;
};

interface MembershipScheduleEditorProps {
  schedules: ScheduleDraft[];
  onSchedulesChange: (schedules: ScheduleDraft[]) => void;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  inputClass: string;
}

export default function MembershipScheduleEditor({
  schedules,
  onSchedulesChange,
  expanded,
  onExpandedChange,
  inputClass,
}: MembershipScheduleEditorProps) {
  return (
    <section className="mt-6">
      <div className="flex items-center justify-between gap-3 border-t border-obc-border pt-4">
        <div>
          <h3 className="font-heading text-[13px] font-semibold text-obc-charcoal">Jadwal</h3>
          <p className="mt-1 text-[11px] text-obc-muted">Atur rentang jam dan harga untuk paket ini.</p>
          <div className="mt-2 inline-flex items-center gap-2 rounded-md border border-[#CFE3A1] bg-[#F3F8E8] px-3 py-2 text-[11px] text-obc-charcoal">
            <BadgePercent size={14} className="shrink-0 text-obc-green" />
            <span>Diskon semua paket membership: <strong className="font-bold text-obc-green">20%</strong></span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onSchedulesChange([...schedules, {
              startTime: "",
              endTime: "",
              originalPrice: schedules[0]?.originalPrice ?? "300000",
              discountPercent: "20",
            }]);
            onExpandedChange(true);
          }}
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-obc-green bg-[#F3F8E8] px-3 text-[11px] font-semibold text-obc-green hover:bg-[#E7F5D0]"
        >
          <Plus size={14} /> Tambah jadwal
        </button>
      </div>
      {schedules.length > 0 && (
        <>
          {!expanded && (
            <div className="mt-3 divide-y divide-obc-border rounded-lg border border-obc-border bg-[#FDFCF7]">
              {schedules.map((schedule, index) => {
                const normal = Number(schedule.originalPrice);
                const member = Number.isFinite(normal) && normal >= 0 ? Math.round(normal * 0.8) : 0;
                return (
                  <div key={index} className="flex flex-col gap-1 px-3 py-2.5 text-[11px] sm:flex-row sm:items-center sm:justify-between">
                    <p className="font-semibold text-obc-charcoal">
                      Jadwal {index + 1}: <span className="text-obc-green">{schedule.startTime || "--:--"}–{schedule.endTime || "--:--"}</span>
                    </p>
                    <p className="text-obc-muted">
                      Normal <strong className="font-heading font-bold tabular-nums text-obc-charcoal">Rp {normal.toLocaleString("id-ID")}</strong>
                      <span className="mx-2 text-obc-border">•</span>
                      Member <strong className="font-heading font-bold tabular-nums text-obc-green">Rp {member.toLocaleString("id-ID")}</strong>
                    </p>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => onExpandedChange(true)}
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-b-lg bg-white text-[11px] font-semibold text-obc-green hover:bg-[#F3F8E8]"
              >
                Lihat jadwal selengkapnya <ChevronDown size={14} />
              </button>
            </div>
          )}
          {expanded && (
            <div className="mt-3 space-y-3">
              {schedules.map((schedule, index) => {
                const originalPrice = Number(schedule.originalPrice);
                const memberPrice = Number.isFinite(originalPrice) && originalPrice >= 0
                  ? Math.round(originalPrice * 0.8)
                  : 0;
                const blockedRanges = schedules
                  .filter((_, otherIndex) => otherIndex !== index)
                  .filter((other) => other.startTime && other.endTime);
                const updateSchedule = (patch: Partial<ScheduleDraft>) => {
                  onSchedulesChange(schedules.map((entry, entryIndex) =>
                    entryIndex === index ? { ...entry, ...patch } : entry,
                  ));
                };

                return (
                  <div key={index} className="rounded-lg border border-obc-border bg-[#FDFCF7] p-3 sm:p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-obc-green">Jadwal {index + 1}</p>
                      {index > 0 && (
                        <button
                          type="button"
                          aria-label={`Hapus jadwal ${index + 1}`}
                          onClick={() => onSchedulesChange(schedules.filter((_, entryIndex) => entryIndex !== index))}
                          className="grid size-8 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted hover:border-obc-red hover:bg-red-50 hover:text-obc-red"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
                        <ScheduleTimeField
                          label="Pilih jam mulai"
                          value={schedule.startTime}
                          blockedRanges={blockedRanges}
                          onChange={(value) => updateSchedule({
                            startTime: value,
                            ...(schedule.endTime && value && schedule.endTime <= value ? { endTime: "" } : {}),
                          })}
                        />
                        <ScheduleTimeField
                          label="Pilih jam selesai"
                          value={schedule.endTime}
                          minimumTime={schedule.startTime}
                          blockedRanges={blockedRanges}
                          onChange={(value) => updateSchedule({ endTime: value })}
                        />
                      </div>
                      <label className="block text-[11px] font-semibold text-obc-charcoal">
                        Harga normal (Rp)
                        <IndonesianCurrencyInput
                          className={inputClass}
                          value={schedule.originalPrice}
                          onValueChange={(value) => updateSchedule({ originalPrice: value })}
                          required
                        />
                      </label>
                      <label className="block text-[11px] font-semibold text-obc-charcoal">
                        Harga member (Rp)
                        <input
                          readOnly
                          value={memberPrice.toLocaleString("id-ID")}
                          className={`${inputClass} cursor-not-allowed bg-obc-ivory font-heading font-bold tabular-nums`}
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {expanded && (
            <button
              type="button"
              onClick={() => onExpandedChange(false)}
              className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg border border-obc-border bg-white px-3 text-[11px] font-semibold text-obc-muted hover:text-obc-charcoal"
            >
              Sembunyikan jadwal <ChevronUp size={14} />
            </button>
          )}
        </>
      )}
    </section>
  );
}
