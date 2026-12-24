import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpenCheck, X } from "lucide-react";

type GuidelineSection = {
	title: string;
	items: string[];
};

type Props = {
	sections: GuidelineSection[];
	buttonLabel?: string;
};

export default function FormGuidelines({ sections, buttonLabel = "Syarat & Ketentuan" }: Props) {
	const [open, setOpen] = useState(false);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const dialogRef = useRef<HTMLElement>(null);

	useEffect(() => {
		if (!open) return;
		const previousOverflow = document.body.style.overflow;
		const previousActiveElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		document.body.style.overflow = "hidden";
		dialogRef.current?.querySelector<HTMLElement>("button")?.focus();
		const handleDialogKeys = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.stopPropagation();
				setOpen(false);
				return;
			}
			if (event.key !== "Tab") return;
			const focusable = dialogRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])");
			if (!focusable?.length) return;
			const first = focusable[0];
			const last = focusable[focusable.length - 1];
			if (event.shiftKey && document.activeElement === first) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault();
				first.focus();
			}
		};
		window.addEventListener("keydown", handleDialogKeys, true);
		return () => {
			document.body.style.overflow = previousOverflow;
			window.removeEventListener("keydown", handleDialogKeys, true);
			if (previousActiveElement?.isConnected) previousActiveElement.focus();
		};
	}, [open]);

	return (
		<>
			<button
				ref={triggerRef}
				type="button"
				onClick={() => setOpen(true)}
				aria-haspopup="dialog"
				aria-expanded={open}
				className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-obc-border bg-white px-3 text-[12px] font-medium text-obc-charcoal transition-colors hover:border-obc-olive hover:bg-[#FDFCF7]"
			>
				<BookOpenCheck size={15} aria-hidden="true" />
				{buttonLabel}
			</button>
			{open && createPortal(
				<div
					className="fixed inset-0 z-[100] grid place-items-center bg-black/50 p-4"
					onMouseDown={(event) => {
						if (event.target === event.currentTarget) setOpen(false);
					}}
				>
					<section
						ref={dialogRef}
						role="dialog"
						aria-modal="true"
						aria-labelledby="form-guidelines-title"
						className="flex max-h-[min(88vh,720px)] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-obc-border bg-white shadow-2xl"
					>
						<header className="flex items-center justify-between gap-4 border-b border-obc-border px-5 py-4">
							<div className="flex items-center gap-3">
								<span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#F0F4E7] text-obc-green"><BookOpenCheck size={18} /></span>
								<div>
									<h2 id="form-guidelines-title" className="font-heading text-[16px] font-semibold text-obc-charcoal">Syarat &amp; Ketentuan Pengisian</h2>
									<p className="mt-0.5 text-[12px] text-obc-muted">Periksa ketentuan sebelum menyimpan data.</p>
								</div>
							</div>
							<button type="button" onClick={() => setOpen(false)} aria-label="Tutup syarat dan ketentuan" className="grid size-9 shrink-0 place-items-center rounded-lg text-obc-muted transition-colors hover:bg-[#FDFCF7] hover:text-obc-charcoal">
								<X size={18} />
							</button>
						</header>
						<div className="overflow-y-auto px-5 py-4">
							<div className="space-y-5">
								{sections.map((section) => (
									<section key={section.title}>
										<h3 className="text-[13px] font-semibold text-obc-charcoal">{section.title}</h3>
										<ul className="mt-2 space-y-2">
											{section.items.map((item) => (
												<li key={item} className="flex gap-2.5 text-[12px] leading-5 text-obc-muted">
													<span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-obc-olive" aria-hidden="true" />
													<span>{item}</span>
												</li>
											))}
										</ul>
									</section>
								))}
							</div>
						</div>
						<footer className="flex justify-end border-t border-obc-border px-5 py-3">
							<button type="button" onClick={() => setOpen(false)} className="h-9 rounded-lg bg-obc-green px-4 text-[12px] font-semibold text-white transition-colors hover:bg-obc-green-hover">Mengerti</button>
						</footer>
					</section>
				</div>,
				document.body,
			)}
		</>
	);
}
