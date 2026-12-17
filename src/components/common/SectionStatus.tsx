import type { ReactNode } from 'react'

type SectionStatusProps = {
	icon: ReactNode
	title: string
	description?: string
	role?: 'status' | 'alert'
	className?: string
}

export default function SectionStatus({
	icon,
	title,
	description,
	role = 'status',
	className = '',
}: SectionStatusProps) {
	return (
		<div role={role} className={`mx-auto flex min-h-20 w-full max-w-2xl items-center justify-center gap-3 rounded-lg border border-obc-border px-4 py-3 text-left ${className}`}>
			<span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e8ede3] text-obc-green">
				{icon}
			</span>
			<div className="min-w-0">
				<p className="font-heading text-sm font-semibold text-obc-charcoal">{title}</p>
				{description && <p className="mt-0.5 text-xs leading-relaxed text-obc-muted">{description}</p>}
			</div>
		</div>
	)
}