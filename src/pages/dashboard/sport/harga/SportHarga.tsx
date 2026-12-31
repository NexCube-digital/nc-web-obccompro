import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarRange, CircleDollarSign, Clock3, Plus, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import ThemedSelect from "../../components/common/ThemedSelect";
import DeleteModal from "../../components/ui/DeleteModal";
import { getDeleteSuccessMessage } from "../../../../services/api";
import { authService } from "../../../../services/auth";
import { roleService } from "../../services/admin/roleService";
import { courtService, type CourtResource } from "../../services/sport/courtService";
import {
  sportService,
  type ActiveStatus,
  type PricingRule,
  type PricingRuleCreateInput,
  type PricingRuleUpdateInput,
  type SportType,
} from "../../services/sport/SportService";
import PricingEditForm, { type PricingRuleDraft } from "./PricingEditForm";
import PricingTable from "./PricingTable";
import PricingRuleDetailModal from "./PricingRuleDetailModal";

const FETCH_LIMIT = 100;
type PricingPayload = PricingRuleCreateInput | PricingRuleUpdateInput;
type PricingDetail = { rule: PricingRule; rateUnitLabel: "jam" | "2 jam" };
type PricingData = [CourtResource[], PricingRule[]];

const pricingQueryKey = ["sport-pricing-data"] as const;
const dayLabels: Record<PricingRule["dayType"], string> = {
  weekday: "Hari kerja",
  weekend: "Akhir pekan",
  holiday: "Hari libur",
};

function SummaryMetric({
  label,
  value,
  note,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  note: string;
  icon: typeof CircleDollarSign;
  tone: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-obc-border bg-white p-4 shadow-[0_1px_3px_rgba(31,51,32,0.04)]">
      <span
        className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}
      >
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] text-obc-muted">{label}</p>
        <p className="mt-0.5 truncate font-heading text-[20px] font-bold text-obc-charcoal">
          {value}
        </p>
        <p className="mt-0.5 truncate text-[10px] text-obc-muted">{note}</p>
      </div>
    </div>
  );
}

export default function SportHarga() {
  const queryClient = useQueryClient();
  const sessionUser = authService.getCurrentSession()?.user;
  const role = sessionUser?.role;
  const rolePermissionsQuery = useQuery({
    queryKey: ["current-role-permissions", sessionUser?.id, role],
    queryFn: roleService.getRolePermissions,
    enabled: Boolean(sessionUser && role),
    staleTime: 0,
    refetchOnMount: "always",
    refetchInterval: 15_000,
  });
  const rolePermissions =
    rolePermissionsQuery.data?.find((item) => item.role === role)?.permissions ?? [];
  const canManage =
    role === "super_admin" ||
    role === "admin" ||
    rolePermissions.includes("all") ||
    rolePermissions.includes("packages");

  const [status, setStatus] = useState<ActiveStatus | "all">("all");
  const [dayType, setDayType] = useState<PricingRule["dayType"] | "all">("all");
  const [editingItem, setEditingItem] = useState<PricingRule | null>(null);
  const [draftItem, setDraftItem] = useState<PricingRuleDraft | null>(null);
  const [activeSelection, setActiveSelection] = useState<{
    resource: CourtResource | null;
    sport: string;
  }>({ resource: null, sport: "all" });
  const [formOpen, setFormOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<PricingDetail | null>(null);
  const [editingRateUnitLabel, setEditingRateUnitLabel] =
    useState<PricingDetail["rateUnitLabel"]>("jam");
  const [deletingItem, setDeletingItem] = useState<PricingRule | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleSelectionChange = useCallback(
    (selection: { resource: CourtResource | null; sport: string }) => {
      setActiveSelection((current) =>
        current.resource?.id === selection.resource?.id && current.sport === selection.sport
          ? current
          : selection,
      );
    },
    [],
  );

  const openCreateForm = (resource?: CourtResource | null, sport?: string) => {
    const targetResource = resource ?? null;
    const prefilledSports: SportType[] =
      sport && sport !== "all"
        ? [sport as SportType]
        : targetResource
          ? (targetResource.sportTypes as SportType[])
          : [];
    setEditingItem(null);
    setDraftItem({
      resource: targetResource
        ? { id: targetResource.id, name: targetResource.name, slug: targetResource.slug }
        : null,
      sportTypes: prefilledSports,
      dayType: dayType !== "all" ? dayType : "weekday",
    });
    setEditingRateUnitLabel(targetResource?.sportTypes.includes("sepakbola") ? "2 jam" : "jam");
    setFormOpen(true);
  };

  const openDuplicateForm = (rule: PricingRule, resource: CourtResource | null) => {
    setEditingItem(null);
    setDraftItem({
      resource: rule.resource,
      sportTypes: rule.sportTypes,
      dayType: rule.dayType,
      tierStartTime: rule.tierStartTime,
      tierEndTime: rule.tierEndTime,
      pricePerHour: rule.pricePerHour,
      minBookingPrice: rule.minBookingPrice,
      minDurationMinutes: rule.minDurationMinutes,
      priority: rule.priority,
      status: rule.status,
    });
    setEditingRateUnitLabel(resource?.sportTypes.includes("sepakbola") ? "2 jam" : "jam");
    setFormOpen(true);
  };

  const pricingQuery = useQuery({
    queryKey: pricingQueryKey,
    queryFn: async (): Promise<PricingData> => {
      const loadAllRules = async () => {
        const firstPage = await sportService.getPricingRules({ page: 1, limit: FETCH_LIMIT });
        const remainingPages = await Promise.all(
          Array.from(
            { length: Math.max(0, firstPage.meta.totalPages - 1) },
            (_, index) => sportService.getPricingRules({ page: index + 2, limit: FETCH_LIMIT }),
          ),
        );
        return [...firstPage.data, ...remainingPages.flatMap((result) => result.data)];
      };
      return Promise.all([courtService.getResources(), loadAllRules()]);
    },
  });
  const resources = pricingQuery.data?.[0] ?? [];
  const rules = pricingQuery.data?.[1] ?? [];
  const loading = pricingQuery.isPending;

  useEffect(() => {
    if (pricingQuery.error) {
      toast.error(
        pricingQuery.error instanceof Error
          ? pricingQuery.error.message
          : "Gagal memuat data tarif dan lapang.",
      );
    }
  }, [pricingQuery.error]);

  const changeStatus = async (item: PricingRule, nextStatus: ActiveStatus) => {
    try {
      await sportService.updatePricingRuleStatus(item.id, nextStatus);
      queryClient.setQueryData<PricingData>(pricingQueryKey, (current) =>
        current
          ? [current[0], current[1].map((rule) => (rule.id === item.id ? { ...rule, status: nextStatus } : rule))]
          : current,
      );
      void queryClient.invalidateQueries({ queryKey: pricingQueryKey });
      toast.success("Status harga berhasil diperbarui.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal memperbarui status harga.",
      );
    }
  };

  const saveItem = async (item: PricingRule | null, payload: PricingPayload) => {
    if (!item) {
      const created = await sportService.createPricingRule(payload as PricingRuleCreateInput);
      queryClient.setQueryData<PricingData>(pricingQueryKey, (current) =>
        current ? [current[0], [created, ...current[1]]] : current,
      );
      void queryClient.invalidateQueries({ queryKey: pricingQueryKey });
      toast.success("Aturan tarif berhasil dibuat.");
      return;
    }
    const updated = await sportService.updatePricingRule(item.id, payload as PricingRuleUpdateInput);
    queryClient.setQueryData<PricingData>(pricingQueryKey, (current) =>
      current
        ? [current[0], current[1].map((rule) => (rule.id === updated.id ? updated : rule))]
        : current,
    );
    void queryClient.invalidateQueries({ queryKey: pricingQueryKey });
    toast.success("Aturan tarif berhasil diperbarui.");
  };

  const confirmDeactivate = async () => {
    if (!deletingItem) return;
    setDeleteLoading(true);
    try {
      await sportService.deletePricingRule(deletingItem.id);
      queryClient.setQueryData<PricingData>(pricingQueryKey, (current) =>
        current ? [current[0], current[1].filter((rule) => rule.id !== deletingItem.id)] : current,
      );
      void queryClient.invalidateQueries({ queryKey: pricingQueryKey });
      toast.success(getDeleteSuccessMessage("Aturan tarif"));
      setDeletingItem(null);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Gagal menghapus aturan tarif.",
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const visibleRules = rules.filter((item) => {
    const matchesStatus = status === "all" || item.status === status;
    const matchesDayType = dayType === "all" || item.dayType === dayType;
    return matchesStatus && matchesDayType;
  });
  const activeCount = visibleRules.filter((item) => item.status === "active").length;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-screen-2xl px-3 py-5 sm:px-6 sm:py-6">
        <header className="mb-6">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-obc-green">
            OBC Sport / Operasional
          </p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <h1 className="font-heading text-[26px] font-bold text-obc-charcoal">
              Harga & tarif
            </h1>
            {!formOpen && canManage && (
              <button
                type="button"
                onClick={() => openCreateForm(activeSelection.resource, activeSelection.sport)}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-obc-green px-4 text-[12px] font-semibold text-white hover:bg-obc-green-hover"
              >
                <Plus size={15} />
                Tambah aturan
              </button>
            )}
          </div>
          <p className="mt-1 max-w-2xl text-[13px] text-obc-muted">
            Kelola aturan tarif lapangan per jam berdasarkan hari, rentang waktu, dan jenis olahraga.
          </p>
        </header>
        {!formOpen && !canManage && (
          <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] text-amber-900">
            <ShieldAlert size={16} className="shrink-0 text-amber-600" />
            <p>
              Mode lihat saja: akun Anda belum memiliki izin pengelolaan Harga & Tarif.
            </p>
          </div>
        )}
        {!formOpen && (
          <>
            <section className="mb-5 grid gap-3 sm:grid-cols-3">
              <SummaryMetric
                label="Aturan tarif"
                value={visibleRules.length.toLocaleString("id-ID")}
                note="Sesuai filter yang dipilih"
                icon={CircleDollarSign}
                tone="bg-[#E7F5D0] text-obc-green"
              />
              <SummaryMetric
                label="Aktif di halaman ini"
                value={activeCount.toLocaleString("id-ID")}
                note={`Dari ${visibleRules.length} item yang dimuat`}
                icon={Clock3}
                tone="bg-[#EAF4F0] text-[#296049]"
              />
              <SummaryMetric
                label="Lapang"
                value={resources.length.toLocaleString("id-ID")}
                note="Lapang tersedia"
                icon={CalendarRange}
                tone="bg-[#FBF0D3] text-[#8A6100]"
              />
            </section>
            <section className="mb-4 flex flex-col gap-4 rounded-xl border border-obc-border bg-white p-4 shadow-[0_1px_3px_rgba(31,51,32,0.04)] lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-[13px] font-semibold text-obc-charcoal">
                  Tarif berdasarkan lapang
                </p>
                <p className="mt-0.5 text-[11px] text-obc-muted">
                  Pilih tab lapang untuk melihat atau mengelola aturannya.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-[11px] font-medium text-obc-muted">
                  <span>Jenis hari</span>
                  <ThemedSelect
                    label="Filter jenis hari harga"
                    value={dayType}
                    options={[
                      { value: "all", label: "Semua hari" },
                      { value: "weekday", label: "Hari kerja" },
                      { value: "weekend", label: "Akhir pekan" },
                      { value: "holiday", label: "Hari libur" },
                    ]}
                    onValueChange={(value) => {
                      setDayType(value as PricingRule["dayType"] | "all");
                    }}
                    className="h-10 min-w-36"
                  />
                </label>
                <label className="flex items-center gap-2 text-[11px] font-medium text-obc-muted">
                  <span>Status</span>
                  <ThemedSelect
                    label="Filter status harga"
                    value={status}
                    options={[
                      { value: "all", label: "Semua status" },
                      { value: "active", label: "Aktif" },
                      { value: "inactive", label: "Nonaktif" },
                    ]}
                    onValueChange={(value) => {
                      setStatus(value as ActiveStatus | "all");
                    }}
                    className="h-10 min-w-36"
                  />
                </label>
              </div>
            </section>
            <PricingTable
              resources={resources}
              rules={visibleRules}
              loading={loading}
              canManage={canManage}
              onStatusChange={changeStatus}
              onSelectionChange={handleSelectionChange}
              onCreateFor={openCreateForm}
              onDuplicate={openDuplicateForm}
              onView={(rule, resource) =>
                setDetailItem({
                  rule,
                  rateUnitLabel: resource?.sportTypes.includes("sepakbola")
                    ? "2 jam"
                    : "jam",
                })
              }
              onEdit={(rule, resource) => {
                setEditingItem(rule);
                setDraftItem(null);
                setEditingRateUnitLabel(resource?.sportTypes.includes("sepakbola") ? "2 jam" : "jam");
                setFormOpen(true);
              }}
              onDelete={setDeletingItem}
            />
          </>
        )}
        {detailItem && !formOpen && (
          <PricingRuleDetailModal
            rule={detailItem.rule}
            rateUnitLabel={detailItem.rateUnitLabel}
            canManage={canManage}
            onClose={() => setDetailItem(null)}
            onDuplicate={() => {
              const targetResource = resources.find((r) => r.id === detailItem.rule.resource?.id) ?? null;
              openDuplicateForm(detailItem.rule, targetResource);
              setDetailItem(null);
            }}
            onEdit={() => {
              setEditingItem(detailItem.rule);
              setDraftItem(null);
              setFormOpen(true);
              setEditingRateUnitLabel(detailItem.rateUnitLabel);
              setDetailItem(null);
            }}
          />
        )}
        {formOpen && (
          <PricingEditForm
            key={
              editingItem?.id ??
              (draftItem
                ? `draft-${draftItem.resource?.id ?? "global"}-${draftItem.dayType ?? "weekday"}-${draftItem.tierStartTime ?? ""}`
                : "new-pricing-rule")
            }
            item={editingItem}
            initialDraft={draftItem}
            existingRules={rules}
            rules={rules}
            resources={resources.map((resource) => ({ id: resource.id, name: resource.name, sportTypes: resource.sportTypes as never }))}
            rateUnitLabel={editingRateUnitLabel}
            onClose={() => { setFormOpen(false); setEditingItem(null); setDraftItem(null); }}
            onSave={(payload) => saveItem(editingItem, payload as PricingPayload)}
          />
        )}
        <DeleteModal
          isOpen={Boolean(deletingItem)}
          title="Hapus aturan tarif?"
          description="Aturan harga dipindahkan ke Sampah dan dapat dipulihkan admin selama 30 hari."
          itemName={
            deletingItem
              ? `${deletingItem.resource?.name ?? "Semua lapang"} · ${dayLabels[deletingItem.dayType]} ${deletingItem.tierStartTime}–${deletingItem.tierEndTime}`
              : undefined
          }
          confirmLabel="Hapus"
          isLoading={deleteLoading}
          onClose={() => setDeletingItem(null)}
          onConfirm={confirmDeactivate}
        />
      </div>
    </DashboardLayout>
  );
}
