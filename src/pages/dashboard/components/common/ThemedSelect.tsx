import { lazy, Suspense } from "react";
import { ChevronDown } from "lucide-react";
import type { ThemedSelectProps } from "./ThemedSelectImpl";

const ThemedSelectImpl = lazy(() => import("./ThemedSelectImpl"));

export default function ThemedSelect(props: ThemedSelectProps) {
	const selectedLabel = props.options.find((option) => option.value === props.value)?.label ?? props.placeholder ?? "";
	const triggerClassName = `group flex h-9 min-w-0 items-center justify-between gap-1.5 rounded-lg border border-obc-border bg-[#FDFCF7] px-2.5 text-[12px] font-medium text-obc-charcoal shadow-sm outline-none transition-colors hover:border-[#9AAD3E] hover:bg-[#F8FAF1] focus-visible:ring-2 focus-visible:ring-[#CDF178] data-[state=open]:border-obc-green data-[state=open]:bg-white disabled:cursor-not-allowed disabled:opacity-60 ${props.capitalize ? "capitalize" : ""} ${props.className ?? ""}`;

	return (
		<Suspense
			fallback={
				<div aria-label={props.label} aria-hidden="true" className={triggerClassName}>
					<span className="min-w-0 flex-1 truncate">{selectedLabel}</span>
					<ChevronDown size={14} className="shrink-0 text-obc-green" />
				</div>
			}
		>
			<ThemedSelectImpl {...props} />
		</Suspense>
	);
}