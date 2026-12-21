import {
  BadgeCheck,
  BarChart3,
  ClipboardCheck,
  ClipboardList,
  DatabaseBackup,
  FileText,
  FileUp,
  GitCompareArrows,
  HeartHandshake,
  LayoutDashboard,
  Salad,
  ScrollText,
  Settings2,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import type { Permission } from "@/lib/rbac";

export type NavItem = {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: Permission;
};

export type NavGroup = {
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItem[];
};

export const navGroups: NavGroup[] = [
  {
    name: "Overview",
    icon: LayoutDashboard,
    items: [{ name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, permission: "dashboard:read" }],
  },
  {
    name: "Registrations",
    icon: Users,
    items: [
      { name: "Members Info", href: "/registrations", icon: Users, permission: "registrations:read" },
      { name: "Event registration", href: "/event-registration", icon: ClipboardCheck, permission: "registrations:create" },
      { name: "Import registrations", href: "/import", icon: FileUp, permission: "import:write" },
      { name: "Duplicate review", href: "/import/review", icon: GitCompareArrows, permission: "import:write" },
    ],
  },
  {
    name: "Insights",
    icon: BarChart3,
    items: [
      { name: "Analytics", href: "/analytics", icon: BarChart3, permission: "analytics:read" },
      { name: "Report", href: "/reports", icon: FileText, permission: "reports:read" },
      { name: "Verification", href: "/verification", icon: BadgeCheck, permission: "verification:read" },
      { name: "Headcount", href: "/headcount", icon: ClipboardList, permission: "headcount:read" },
    ],
  },
  {
    name: "Welfare",
    icon: HeartHandshake,
    items: [{ name: "Special Diet", href: "/special-diet", icon: Salad, permission: "diet:read" }],
  },
  {
    name: "Administration",
    icon: ShieldCheck,
    items: [
      { name: "Backup & Restore", href: "/backups", icon: DatabaseBackup, permission: "backups:read" },
      { name: "User Management", href: "/users", icon: UserCog, permission: "users:read" },
      { name: "Audit Log", href: "/audit", icon: ScrollText, permission: "audit:read" },
      { name: "Settings", href: "/settings", icon: Settings2, permission: "settings:write" },
    ],
  },
];

export const navItems = navGroups.flatMap((group) => group.items);

export function visibleNavigationGroups(permissions: string[]): NavGroup[] {
  const allowed = new Set(permissions);
  return navGroups.map((group) => ({ ...group, items: group.items.filter((item) => allowed.has(item.permission)) })).filter((group) => group.items.length > 0);
}

export function findActiveNavigation(pathname: string, groups: NavGroup[] = navGroups): { group: NavGroup; item: NavItem } | null {
  const matches = groups.flatMap((group) => group.items.map((item) => ({ group, item }))).filter(({ item }) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  return matches.sort((a, b) => b.item.href.length - a.item.href.length)[0] ?? null;
}

export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("") || "DR";
}
