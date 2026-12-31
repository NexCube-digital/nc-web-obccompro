import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Building2,
  Check,
  ChevronDown,
  Globe,
  LayoutGrid,
  LoaderCircle,
  Receipt,
  ShieldCheck,
  X,
} from "lucide-react";
import FormGuidelines from "../../../../components/ui/FormGuidelines";
import {
  PERMISSION_LABELS,
  ROLE_PERMISSION_GROUPS,
  ROLE_LABELS,
  ROLE_PERMISSION_OPTIONS,
  type RolePermission,
} from "../../services/admin/roleService";

type Props = {
  rolePermission: RolePermission;
  saving: boolean;
  onCancel: () => void;
  onSave: (permissions: string[]) => void;
};

const groupIcons: Record<string, typeof LayoutGrid> = {
  dashboard: LayoutGrid,
  content: Globe,
  "master-data": Building2,
  administration: Receipt,
};

export default function RolePermissionForm({
  rolePermission,
  saving,
  onCancel,
  onSave,
}: Props) {
  const [selected, setSelected] = useState<string[]>(
    rolePermission.permissions,
  );
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    content: true,
  });
  const options = useMemo(() => {
    const known = ROLE_PERMISSION_OPTIONS.map((option) => option.key);
    const additional = rolePermission.permissions.filter(
      (permission) => !known.includes(permission as (typeof known)[number]),
    );
    return [
      ...ROLE_PERMISSION_OPTIONS.map((option) => ({
        key: option.key,
        label: option.label,
      })),
      ...additional.map((key) => ({
        key,
        label: PERMISSION_LABELS[key] ?? key,
      })),
    ];
  }, [rolePermission.permissions]);
  const additionalOptions = options.filter(
    (option) => !ROLE_PERMISSION_OPTIONS.some((known) => known.key === option.key),
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel, saving]);

  const toggle = (permission: string) => {
    setSelected((current) => {
      const hasAll = current.includes("all");
      const base = hasAll
        ? options.filter((option) => option.key !== "all").map((option) => option.key)
        : current.filter((item) => item !== "all");
      const isSelected = hasAll || current.includes(permission);
      return isSelected
        ? base.filter((item) => item !== permission)
        : [...new Set([...base, permission])];
    });
  };

  const toggleGroup = (permissions: string[]) => {
    setSelected((current) => {
      const hasAll = current.includes("all");
      const base = hasAll
        ? options.filter((option) => option.key !== "all").map((option) => option.key)
        : current.filter((item) => item !== "all");
      const isSelected = hasAll || permissions.every((permission) => current.includes(permission));
      const updated = isSelected
        ? base.filter((item) => !permissions.includes(item))
        : [...base, ...permissions];
      return [...new Set(updated)];
    });
  };

  const toggleAll = () => {
    setSelected((current) =>
      current.includes("all")
        ? current.filter((permission) => permission !== "all")
        : [...current, "all"],
    );
  };

  const selectedCount = selected.includes("all")
    ? options.length - 1
    : new Set(selected.filter((permission) => permission !== "all")).size;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave(selected);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onCancel();
      }}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="role-permission-title"
        aria-describedby="role-permission-description"
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-obc-border bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-obc-border bg-[#FDFCF7] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green">
              <ShieldCheck size={19} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-obc-green">
                Pengaturan akses
              </p>
              <h2
                id="role-permission-title"
                className="mt-1 truncate font-heading text-lg font-bold text-obc-charcoal"
              >
                {ROLE_LABELS[rolePermission.role] ?? rolePermission.role}
              </h2>
              <p
                id="role-permission-description"
                className="mt-0.5 text-[12px] text-obc-muted"
              >
                Pilih menu yang dapat diakses role ini.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <FormGuidelines sections={[{ title: "Pengaturan akses", items: ["Pilih hanya menu yang dibutuhkan role ini untuk menjalankan tugasnya.", "Akses tambahan yang tidak dikenal tetap ditampilkan; jangan hapus kecuali sudah dipastikan tidak digunakan.", "Perubahan permission berlaku untuk seluruh akun dengan role ini. Tinjau pilihan sebelum menyimpan."] }]} />
            <button type="button" onClick={onCancel} disabled={saving} aria-label="Tutup editor permission" className="grid size-9 shrink-0 place-items-center rounded-lg border border-obc-border bg-white text-obc-muted transition-colors hover:bg-obc-ivory hover:text-obc-charcoal disabled:cursor-not-allowed disabled:opacity-50"><X size={17} /></button>
          </div>
        </header>
        <div className="overflow-y-auto p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-[13px] font-semibold text-obc-charcoal">
              Hak akses berdasarkan menu
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F8E8] px-3 py-1.5 text-[11px] font-semibold text-obc-green">
              <Check size={13} />
              {selectedCount} dari {options.length - 1} akses dipilih
            </span>
          </div>
          <div className="space-y-3">
            <label className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-colors focus-within:ring-2 focus-within:ring-[#CDF178] ${selected.includes("all") ? "border-obc-green bg-[#F3F8E8]" : "border-obc-border bg-white hover:bg-[#FDFCF7]"}`}>
              <input
                type="checkbox"
                checked={selected.includes("all")}
                onChange={toggleAll}
                className="size-4 shrink-0 accent-[#1F3320]"
              />
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green">
                <ShieldCheck size={17} />
              </span>
              <span className="min-w-0">
                <span className="block text-[12px] font-semibold text-obc-charcoal">Akses semua</span>
                <span className="mt-0.5 block text-[10px] text-obc-muted">Pilih seluruh menu yang tersedia</span>
              </span>
              <span className="ml-auto hidden text-[10px] font-semibold text-obc-green sm:block">SEMUA MODUL</span>
            </label>

            <div className="grid items-start gap-3 md:grid-cols-2">
              {ROLE_PERMISSION_GROUPS.map((group) => {
              const groupPermissions = [...new Set(group.items.map((item) => item.key))];
              const selectedInGroup = groupPermissions.filter((permission) =>
                selected.includes("all") || selected.includes(permission),
              ).length;
              const checked = selected.includes("all") || selectedInGroup === groupPermissions.length;
              const partiallyChecked = !checked && selectedInGroup > 0;
              const expanded = expandedGroups[group.key] ?? false;
              const GroupIcon = groupIcons[group.key] ?? ShieldCheck;
              return (
                <section key={group.key} className={`overflow-hidden rounded-lg border bg-white transition-colors ${selectedInGroup > 0 ? "border-[#B8D88B]" : "border-obc-border"}`}>
                  <div className={`flex items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-4 ${selectedInGroup > 0 ? "bg-[#F8FAF3]" : "bg-white"}`}>
                    <label className="flex min-w-0 cursor-pointer items-center gap-2 sm:gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        ref={(element) => {
                          if (element) element.indeterminate = partiallyChecked;
                        }}
                        onChange={() => toggleGroup(groupPermissions)}
                        className="size-4 shrink-0 accent-[#1F3320]"
                      />
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#E7F5D0] text-obc-green sm:size-9">
                        <GroupIcon size={16} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] font-semibold text-obc-charcoal sm:text-[13px]">{group.label}</span>
                        <span className="mt-0.5 block text-[10px] text-obc-muted">{group.items.length} menu</span>
                      </span>
                    </label>
                    <span aria-label={`${selectedInGroup} dari ${groupPermissions.length} permission dipilih`} className={`ml-auto shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold sm:px-2.5 sm:text-[10px] ${selectedInGroup > 0 ? "bg-[#E7F5D0] text-obc-green" : "bg-[#F1EFE8] text-obc-muted"}`}>
                      <span className="sm:hidden">{selectedInGroup}/{groupPermissions.length}</span>
                      <span className="hidden sm:inline">{selectedInGroup}/{groupPermissions.length} dipilih</span>
                    </span>
                    <button
                      type="button"
                      aria-label={`${expanded ? "Tutup" : "Buka"} ${group.label}`}
                      aria-expanded={expanded}
                      aria-controls={`permission-group-${group.key}`}
                      onClick={() => setExpandedGroups((current) => ({ ...current, [group.key]: !expanded }))}
                      className="grid size-8 shrink-0 place-items-center rounded-md text-obc-muted transition-colors hover:bg-obc-ivory hover:text-obc-charcoal"
                    >
                      <ChevronDown size={15} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
                    </button>
                  </div>
                  {expanded && (
                    <div id={`permission-group-${group.key}`} className="grid border-t border-obc-border sm:grid-cols-2">
                      {group.items.map((option, index) => {
                        const optionChecked = selected.includes("all") || selected.includes(option.key);
                        return (
                          <label key={`${group.key}-${option.key}-${index}`} className="flex min-h-12 cursor-pointer items-center gap-3 border-b border-obc-border px-4 py-3 last:border-b-0 hover:bg-[#FDFCF7] focus-within:ring-2 focus-within:ring-inset focus-within:ring-[#CDF178]">
                            <input
                              type="checkbox"
                              checked={optionChecked}
                              onChange={() => toggle(option.key)}
                              className="size-4 shrink-0 accent-[#1F3320]"
                            />
                            <span className="min-w-0">
                              <span className={`block text-[12px] font-medium ${optionChecked ? "text-obc-charcoal" : "text-obc-muted"}`}>{option.label}</span>
                              <span className="mt-0.5 block truncate text-[10px] text-obc-muted">{option.key}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
              })}
            </div>

            {additionalOptions.length > 0 && (
              <section className="overflow-hidden rounded-lg border border-obc-border bg-white md:col-span-2">
                <div className="px-4 py-3 text-[13px] font-semibold text-obc-charcoal">Permission tambahan</div>
                <div className="grid border-t border-obc-border sm:grid-cols-2">
                  {additionalOptions.map((option) => {
                    const checked = selected.includes("all") || selected.includes(option.key);
                    return (
                      <label key={option.key} className="flex min-h-12 cursor-pointer items-center gap-3 border-b border-obc-border px-4 py-3 hover:bg-[#FDFCF7]">
                        <input type="checkbox" checked={checked} onChange={() => toggle(option.key)} className="size-4 shrink-0 accent-[#1F3320]" />
                        <span className="min-w-0">
                          <span className="block text-[12px] font-medium text-obc-charcoal">{option.label}</span>
                          <span className="mt-0.5 block truncate text-[10px] text-obc-muted">{option.key}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
        <footer className="flex flex-col-reverse gap-2 border-t border-obc-border bg-[#FDFCF7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-[11px] text-obc-muted">
            Perubahan berlaku untuk role{" "}
            <span className="font-semibold text-obc-charcoal">
              {ROLE_LABELS[rolePermission.role] ?? rolePermission.role}
            </span>
            .
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="h-10 rounded-lg border border-obc-border bg-white px-4 text-[13px] font-medium text-obc-charcoal transition-colors hover:bg-obc-ivory disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-obc-green px-4 text-[13px] font-semibold text-white transition-colors hover:bg-obc-green-hover disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? (
                <>
                  <LoaderCircle size={15} className="animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Check size={15} />
                  Simpan perubahan
                </>
              )}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}
