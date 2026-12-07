"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  BadgeCheck,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  DatabaseBackup,
  LayoutDashboard,
  LogOut,
  Salad,
  Settings,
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

export const navItems: NavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, permission: "dashboard:read" },
  { name: "Registrations", href: "/registrations", icon: Users, permission: "registrations:read" },
  { name: "Analytics", href: "/analytics", icon: BarChart3, permission: "analytics:read" },
  { name: "Verification", href: "/verification", icon: BadgeCheck, permission: "verification:read" },
  { name: "Special Diet", href: "/special-diet", icon: Salad, permission: "diet:read" },
  { name: "Backup & Restore", href: "/backups", icon: DatabaseBackup, permission: "backups:read" },
  { name: "User Management", href: "/users", icon: UserCog, permission: "users:read" },
  { name: "Settings", href: "/settings", icon: Settings, permission: "settings:write" },
];

export type ShellUser = { name: string; email: string; role: string };

function NavLinks({ permissions, onNavigate, collapsed }: { permissions: string[]; onNavigate?: () => void; collapsed?: boolean }) {
  const pathname = usePathname();
  const visible = navItems.filter((item) => permissions.includes(item.permission));
  return (
    <nav className="flex flex-col gap-1" aria-label="Main navigation">
      {visible.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-sidebar-primary text-white shadow-sm"
                : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-white"
            }`}
          >
            <Icon className="h-4.5 w-4.5 shrink-0" />
            {!collapsed && <span className="truncate">{item.name}</span>}
            {!collapsed && active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />}
          </Link>
        );
      })}
      {!visible.length && <p className="px-3 py-4 text-xs text-sidebar-foreground/60">No modules available.</p>}
    </nav>
  );
}

export function Sidebar({ user, permissions }: { user: ShellUser; permissions: string[] }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem("retreat.sidebar.collapsed") === "1");
    setMounted(true);
  }, []);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("retreat.sidebar.collapsed", next ? "1" : "0");
  };

  const effective = mounted ? collapsed : false;

  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-all duration-200 lg:flex ${
        effective ? "w-[76px]" : "w-64"
      }`}
    >
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1 text-white">
          <img src="/logo.jpg" alt="December 2026 Retreat logo" className="h-full w-full object-contain" />
        </div>
        {!effective && (
          <div className="min-w-0">
            <p className="text-sm font-bold tracking-wide text-white">DECEMBER 2026 RETREAT</p>
            <p className="truncate text-[11px] text-sidebar-foreground/60">Registration Portal</p>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <NavLinks permissions={permissions} collapsed={effective} />
      </div>

      <div className="border-t border-sidebar-border p-3">
        {!effective && (
          <div className="mb-2 rounded-lg bg-sidebar-accent px-3 py-2">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-xs text-sidebar-foreground/60">{user.email}</p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">{user.role}</p>
          </div>
        )}
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => void signOut({ callbackUrl: "/login" })}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/75 transition hover:bg-sidebar-accent hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            {!effective && <span>Log out</span>}
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={effective ? "Expand navigation" : "Collapse navigation"}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-sidebar-foreground/60 transition hover:bg-sidebar-accent hover:text-white"
          >
            {effective ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </aside>
  );
}

export { NavLinks };
