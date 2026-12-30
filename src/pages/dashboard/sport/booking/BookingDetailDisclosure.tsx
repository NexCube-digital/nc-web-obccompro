import type { ReactNode } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";

type BookingDetailDisclosureProps = {
  id: string;
  title: string;
  icon: LucideIcon;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
};

export default function BookingDetailDisclosure({
  id,
  title,
  icon: Icon,
  expanded,
  onToggle,
  children,
}: BookingDetailDisclosureProps) {
  return (
    <section className="border-t border-obc-border pt-3">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={onToggle}
        className="flex min-h-9 w-full items-center justify-between gap-3 rounded-lg px-2 text-left text-[11px] font-semibold text-obc-charcoal transition-colors hover:bg-obc-ivory"
      >
        <span className="flex items-center gap-2">
          <Icon size={14} className="text-obc-green" />
          {title}
        </span>
        <span className="flex items-center gap-1 text-obc-muted">
          {expanded ? "Sembunyikan" : "Lihat"}
          <ChevronDown size={14} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
        </span>
      </button>
      {expanded && <div id={id} className="mt-2">{children}</div>}
    </section>
  );
}
