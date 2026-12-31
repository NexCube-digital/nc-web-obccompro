import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import TransitionLink from "../../../../components/common/TransitionLink";
import { authService } from "../../../../services/auth";
import { roleService } from "../../services/admin/roleService";
import obcLogo from "../../../../assets/logo/obclogo.webp";
import {
  ArchiveRestore,
  Building2,
  ChevronDown,
  Dumbbell,
  FileBarChart,
  Globe,
  LayoutGrid,
  BadgePercent,
  Receipt,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

type MenuItem = {
  label: string;
  icon: LucideIcon;
  to?: string;
  category?: string;
  roles: StaffRole[];
  permission?: string;
  children?: { label: string; to: string; roles: StaffRole[]; permission?: string }[];
};

type StaffRole = "super_admin" | "admin" | "marketing" | "sport";

const ALL_ROLES: StaffRole[] = ["super_admin", "admin", "marketing", "sport"];
const ADMIN_ROLES: StaffRole[] = ["super_admin", "admin"];
const SUPER_ADMIN_ROLE: StaffRole[] = ADMIN_ROLES;

const MENU: MenuItem[] = [
  { label: "Dashboard", icon: LayoutGrid, to: "/dashboard", roles: ALL_ROLES, permission: "dashboard" },
  {
    label: "Konten Website",
    icon: Globe,
    roles: ALL_ROLES,
    children: [
      { label: "Unit Bisnis", to: "/admin/cms/unit-bisnis", roles: ALL_ROLES, permission: "portfolios" },
      { label: "Portfolio", to: "/admin/portfolio", roles: ALL_ROLES, permission: "portfolios" },
      { label: "Testimoni", to: "/testimoni", roles: ALL_ROLES, permission: "testimonials" },
      { label: "Kontak Situs", to: "/kontak-lokasi", roles: ALL_ROLES, permission: "contacts" },
    ],
  },
  { label: "Booking", category: "Data master", icon: Dumbbell, to: "/sport/booking", roles: ALL_ROLES, permission: "bookings" },
  { label: "Lapangan", category: "Data master", icon: Building2, to: "/sport/court", roles: ALL_ROLES, permission: "resources" },
  { label: "Harga & Tarif", category: "Data master", icon: Receipt, to: "/sport/harga", roles: ALL_ROLES, permission: "packages" },
  { label: "Staff", category: "Data master", icon: Users, to: "/staff", roles: SUPER_ADMIN_ROLE },
  { label: "Promo", category: "Data master", icon: BadgePercent, to: "/sport/promo", roles: ALL_ROLES, permission: "packages" },
  { label: "Membership", category: "Data master", icon: Users, to: "/sport/membership", roles: ALL_ROLES, permission: "memberships" },
  { label: "Invoice", category: "Administrasi", icon: Receipt, to: "/admin/invoices", roles: ALL_ROLES, permission: "invoices" },
  { label: "Pelanggan", category: "Administrasi", icon: Users, to: "/admin/customers", roles: ALL_ROLES, permission: "users" },
  { label: "Laporan", category: "Administrasi", icon: FileBarChart, to: "/laporan", roles: ALL_ROLES, permission: "finances" },
  {
    label: "Akses & Audit",
    category: "Administrasi",
    icon: FileBarChart,
    roles: SUPER_ADMIN_ROLE,
    children: [
      { label: "Role & Permission", to: "/admin/role-permissions", roles: SUPER_ADMIN_ROLE },
      { label: "Audit Log", to: "/admin/activities", roles: SUPER_ADMIN_ROLE },
    ],
  },
  { label: "Sampah", category: "Administrasi", icon: ArchiveRestore, to: "/admin/trash", roles: ADMIN_ROLES },

];

type Props = {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onExpand: () => void;
};

const isDesktop = () =>
  typeof window !== "undefined" && window.innerWidth >= 1024;

let savedSidebarScrollTop = 0;

export default function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
  onExpand,
}: Props) {
  const location = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const sessionUser = authService.getCurrentSession()?.user;
  const role = sessionUser?.role as StaffRole | undefined;
  const rolePermissionsQuery = useQuery({
    queryKey: ["current-role-permissions", sessionUser?.id, role],
    queryFn: roleService.getRolePermissions,
    enabled: Boolean(sessionUser && role),
    staleTime: 0,
    refetchOnMount: "always",
    refetchInterval: 15_000,
  });
  const permissions = rolePermissionsQuery.data?.find((item) => item.role === role)?.permissions ?? [];
  const canAccessPermission = (permission?: string) =>
    role === "admin" || role === "super_admin" || !permission || permissions.includes("all") || permissions.includes(permission);
  const visibleMenu = MENU.flatMap((item) => {
    if (!role) return [];
    if (!item.children) return item.roles.includes(role) && canAccessPermission(item.permission) ? [item] : [];
    const children = item.children.filter((child) => child.roles.includes(role) && canAccessPermission(child.permission));
    return children.length ? [{ ...item, children }] : [];
  });
  const activeGroup = visibleMenu.find((item) => item.children?.some((child) =>
    location.pathname === child.to || location.pathname.startsWith(`${child.to}/`),
  ))?.label ?? null;
  const [expanded, setExpanded] = useState<string | null>(() =>
    (role === "marketing" || role === "sport") && visibleMenu.some((item) => item.label === "Konten Website")
      ? "Konten Website"
      : activeGroup,
  );

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    nav.scrollTop = savedSidebarScrollTop;
    return () => {
      savedSidebarScrollTop = nav.scrollTop;
    };
  }, []);

  const hide = collapsed ? "lg:hidden" : "";
  const center = collapsed ? "lg:justify-center lg:gap-0 lg:px-0" : "";

  const itemCls = `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium transition-colors ${center}`;
  const idle = "text-obc-charcoal hover:bg-obc-hover-surface";
  const active = "bg-[#CDF178] text-[#1F3320]";

  const handleGroup = (label: string) => {
    if (collapsed && isDesktop()) {
      onExpand();
      setExpanded(label);
      return;
    }
    setExpanded(expanded === label ? null : label);
  };

  return (
    <>
      {/* Overlay (khusus mobile/tablet) */}
      <div
        onClick={onCloseMobile}
        className={`fixed inset-0 z-30 bg-black/40 transition-opacity lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[258px] max-w-[85vw] flex-col border-r border-obc-border bg-white transition-[width,transform] duration-200 lg:max-w-none lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "lg:w-[76px]" : "lg:w-[258px]"}`}
      >
        {/* Logo */}
        <div
          className={`flex h-[76px] shrink-0 items-center justify-between px-5 ${
            collapsed ? "lg:justify-center lg:px-0" : ""
          }`}
        >
          <div className="flex items-center gap-2">
            <img
              src={obcLogo}
              alt="Logo OBC Onny Barber Center"
              className={`h-10 shrink-0 object-contain ${collapsed ? "lg:w-12" : "w-14"}`}
            />
            
            <div className={`leading-tight ${hide}`}>
              <p className="font-heading text-[18px] font-bold text-obc-charcoal">
                Panel Admin
              </p>
              <p className="font-body text-[11px] text-obc-muted">
                Compro & Sport
              </p>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="rounded-lg p-1.5 text-obc-muted hover:bg-obc-hover-surface lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Menu */}
        <nav
          ref={navRef}
          className={`flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 ${
            collapsed ? "lg:px-3" : ""
          }`}
        >
          
          {collapsed && <div className="mb-2 hidden border-t border-obc-border lg:block" />}

          <ul className="space-y-0.5">
            {visibleMenu.map((item, index) => {
              const Icon = item.icon;
              const tip = collapsed ? item.label : undefined;
              const previousCategory = visibleMenu[index - 1]?.category;
              const showCategory = item.category && item.category !== previousCategory;

              if (!item.children) {
                return (
                  <Fragment key={item.label}>
                    {showCategory && <li className={`px-3 pb-1 pt-4 font-heading text-[10px] font-semibold tracking-[0.1em] text-obc-muted ${hide}`}>{item.category}</li>}
                    <li>
                      <TransitionLink
                        to={item.to!}
                        title={tip}
                        onClick={onCloseMobile}
                        className={({ isActive }) => `${itemCls} ${isActive ? active : idle}`}
                      >
                        <Icon size={18} strokeWidth={1.8} className="shrink-0" />
                        <span className={`truncate ${hide}`}>{item.label}</span>
                      </TransitionLink>
                    </li>
                  </Fragment>
                );
              }

              const isOpen = role === "marketing" || role === "sport" || expanded === item.label;
              const hasActiveChild = item.children.some((child) =>
                location.pathname === child.to || location.pathname.startsWith(`${child.to}/`),
              );
              const groupLabelId = `sidebar-group-${item.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
              return (
                <Fragment key={item.label}>
                  {showCategory && <li className={`px-3 pb-1 pt-4 font-heading text-[10px] font-semibold tracking-[0.1em] text-obc-muted ${hide}`}>{item.category}</li>}
                  <li>
                    <button
                      type="button"
                      onClick={() => role !== "marketing" && role !== "sport" && handleGroup(item.label)}
                      aria-expanded={role === "marketing" || role === "sport" ? true : isOpen}
                      aria-controls={groupLabelId}
                      title={tip}
                      className={`${itemCls} w-full ${isOpen || hasActiveChild ? "bg-[#F6F9E9] text-[#1F3320]" : idle}`}
                    >
                      <Icon size={18} strokeWidth={1.8} className="shrink-0" />
                      <span className={`flex-1 truncate text-left ${hide}`}>{item.label}</span>
                      {role !== "marketing" && role !== "sport" && <ChevronDown size={16} className={`shrink-0 text-obc-muted transition-transform ${hide} ${isOpen ? "rotate-180" : ""}`} />}
                    </button>
                    {isOpen && (
                      <ul id={groupLabelId} aria-label={item.label} className={`ml-[21px] mt-0.5 space-y-0.5 border-l border-obc-border pl-3 ${hide}`}>
                        {item.children.map((child) => (
                          <li key={child.to}>
                            <TransitionLink
                              to={child.to}
                              onClick={onCloseMobile}
                              className={({ isActive }) => `block rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${isActive ? active : "text-obc-muted hover:bg-obc-hover-surface hover:text-obc-charcoal"}`}
                            >
                              {child.label}
                            </TransitionLink>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                </Fragment>
              );
            })}
          </ul>
        </nav>

        
      </aside>
    </>
  );
}