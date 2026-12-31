import { Clock3, Copy, Eye, Pencil, Trash2 } from "lucide-react";
import ThemedSelect from "../../components/common/ThemedSelect";
import type { ActiveStatus, PricingRule } from "../../services/sport/SportService";
import { sportOptions, type CourtResource } from "../../services/sport/courtService";
import { formatIdr } from "../../../../utils/formatters";

export const dayLabels: Record<PricingRule["dayType"], string> = {
  weekday: "Hari kerja",
  weekend: "Akhir pekan",
  holiday: "Hari libur",
};

const sportLabel = (value: string) =>
  sportOptions.find((option) => option.value === value)?.label ?? value.replaceAll("_", " ");

type Props = {
  rule: PricingRule;
  selectedResource: CourtResource | null;
  rateUnitLabel: "jam" | "2 jam";
  canManage?: boolean;
  onStatusChange: (item: PricingRule, status: ActiveStatus) => void;
  onView: (item: PricingRule, resource: CourtResource | null) => void;
  onEdit: (item: PricingRule, resource: CourtResource | null) => void;
  onDuplicate?: (item: PricingRule, resource: CourtResource | null) => void;
  onDelete: (item: PricingRule) => void;
};

const statusLabels: Record<ActiveStatus, string> = {
  active: "Aktif",
  inactive: "Nonaktif",
};

const statusClasses: Record<ActiveStatus, string> = {
  active: "!bg-[#E7F5D0] !text-[#1F3320]",
  inactive: "!bg-[#F1EFE8] !text-obc-muted",
};

const timePeriods = [
  { label: "Pagi", from: 0, to: 12 * 60, style: "bg-[#FBF0D3] text-[#8A6100]" },
  {
    label: "Siang",
    from: 12 * 60,
    to: 17 * 60,
    style: "bg-[#E7F5D0] text-[#1F3320]",
  },
  {
    label: "Malam",
    from: 17 * 60,
    to: 24 * 60,
    style: "bg-[#EAF4F0] text-[#296049]",
  },
];

const toMinutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

const getTimePeriods = (rule: PricingRule) => {
  const start = toMinutes(rule.tierStartTime);
  const end = toMinutes(rule.tierEndTime);

  return timePeriods.filter((period) => start < period.to && end > period.from);
};

const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${minutes} menit`;
  if (remainingMinutes === 0) return `${hours} jam`;
  return `${hours} jam ${remainingMinutes} menit`;
};

const getMinimumBookingLabel = (
  rule: PricingRule,
  rateUnitLabel: "jam" | "2 jam",
) => {
  const minimumMinutes = Math.max(
    rule.minDurationMinutes ?? 0,
    rateUnitLabel === "2 jam" ? 120 : 60,
  );

  return `Min. booking ${formatDuration(minimumMinutes)} (${minimumMinutes} menit)`;
};

export default function PricingRuleRow({
  rule,
  selectedResource,
  rateUnitLabel,
  canManage = true,
  onStatusChange,
  onView,
  onEdit,
  onDuplicate,
  onDelete,
}: Props) {
  return (
    <tr className="border-t border-obc-border transition-colors hover:bg-[#F8FAF4]">
      <td className="whitespace-nowrap px-4 py-4">
        <p className="inline-flex items-center gap-1.5 font-semibold text-obc-charcoal">
          <Clock3 size={14} className="text-obc-green" />
          {rule.tierStartTime}–{rule.tierEndTime}
        </p>
        <p className="mt-1 flex flex-wrap gap-1">
          <span className="rounded-md bg-[#F1EFE8] px-2 py-1 text-[10px] font-medium text-obc-charcoal">
            {dayLabels[rule.dayType]}
          </span>
          {rule.sportTypes?.length ? (
            rule.sportTypes.map((sport) => (
              <span
                key={sport}
                className="rounded-md bg-[#E7F5D0] px-2 py-1 text-[10px] font-semibold text-[#1F3320]"
              >
                {sportLabel(sport)}
              </span>
            ))
          ) : (
            <span className="rounded-md bg-[#F3F3EE] px-2 py-1 text-[10px] font-medium text-obc-muted">
              Semua olahraga di lapang ini
            </span>
          )}
        </p>
        {!rule.resource && (
          <p className="mt-1 text-[9px] text-obc-muted">
            Berlaku untuk semua lapang
          </p>
        )}
      </td>
      <td className="px-4 py-4">
        <div className="flex flex-wrap gap-1">
          {getTimePeriods(rule).map((period) => (
            <span
              key={period.label}
              className={`rounded-md px-2 py-1 text-[10px] font-semibold ${period.style}`}
            >
              {period.label}
            </span>
          ))}
        </div>
      </td>
      <td className="whitespace-nowrap px-4 py-4">
        <p className="font-heading text-[14px] font-bold text-obc-charcoal">
          {formatIdr(rule.pricePerHour)}
        </p>
      </td>
      <td className="px-4 py-4">
        {rule.minBookingPrice != null && (
          <p className="font-medium text-obc-charcoal">
            Minimum harga {formatIdr(rule.minBookingPrice)}
          </p>
        )}
        <p className="mt-1">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#E7F5D0] px-2 py-1 text-[10px] font-semibold text-[#1F3320]">
            <Clock3 size={12} aria-hidden="true" />
            {getMinimumBookingLabel(rule, rateUnitLabel)}
          </span>
        </p>
      </td>
      <td className="px-4 py-4">
        {canManage ? (
          <ThemedSelect
            label={`Status tarif ${rule.tierStartTime} ${dayLabels[rule.dayType]}`}
            value={rule.status}
            options={(["active", "inactive"] as ActiveStatus[]).map((status) => ({
              value: status,
              label: statusLabels[status],
            }))}
            onValueChange={(value) => onStatusChange(rule, value as ActiveStatus)}
            className={`h-8 w-fit rounded-full border-0 px-2.5 py-1.5 text-[10px] font-bold ${statusClasses[rule.status]}`}
          />
        ) : (
          <span
            className={`inline-flex h-7 items-center rounded-full px-2.5 text-[10px] font-bold ${statusClasses[rule.status]}`}
          >
            {statusLabels[rule.status]}
          </span>
        )}
      </td>
      <td className="px-4 py-4">
        <div className="flex justify-end gap-1">
          <button
            type="button"
            onClick={() => onView(rule, selectedResource)}
            title="Lihat detail"
            aria-label={`Detail tarif ${rule.tierStartTime} ${dayLabels[rule.dayType]}`}
            className="grid size-9 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:border-obc-green hover:bg-[#F3F8E8] hover:text-obc-green"
          >
            <Eye size={14} />
          </button>
          {canManage && onDuplicate && (
            <button
              type="button"
              onClick={() => onDuplicate(rule, selectedResource)}
              title="Duplikat aturan tarif"
              aria-label={`Duplikat tarif ${rule.tierStartTime} ${dayLabels[rule.dayType]}`}
              className="grid size-9 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:border-obc-green hover:bg-[#F3F8E8] hover:text-obc-green"
            >
              <Copy size={14} />
            </button>
          )}
          {canManage && (
            <>
              <button
                type="button"
                onClick={() => onEdit(rule, selectedResource)}
                title="Edit aturan tarif"
                aria-label={`Edit tarif ${rule.tierStartTime} ${dayLabels[rule.dayType]}`}
                className="grid size-9 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:border-obc-green hover:bg-[#F3F8E8] hover:text-obc-green"
              >
                <Pencil size={14} />
              </button>
              <button
                type="button"
                onClick={() => onDelete(rule)}
                title="Hapus aturan tarif"
                aria-label={`Hapus tarif ${rule.tierStartTime} ${dayLabels[rule.dayType]}`}
                className="grid size-9 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:border-obc-red hover:bg-red-50 hover:text-obc-red"
              >
                <Trash2 size={14} />
              </button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}
