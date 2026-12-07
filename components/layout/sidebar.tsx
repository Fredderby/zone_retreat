"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { ChevronDown, ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { findActiveNavigation, initials, visibleNavigationGroups, type NavGroup } from "./navigation";

export type ShellUser = { name: string; email: string; role: string };
export type { NavItem } from "./navigation";
export { navItems } from "./navigation";

function groupDefaultOpen(group: NavGroup, activeGroup: string | null): boolean {
  return group.items.length > 1 || group.name === activeGroup;
}

function NavLinks({ permissions, onNavigate, collapsed }: { permissions: string[]; onNavigate?: () => void; collapsed?: boolean }) {
  const pathname = usePathname();
  const visibleGroups = useMemo(() => visibleNavigationGroups(permissions), [permissions]);
  const active = useMemo(() => findActiveNavigation(pathname, visibleGroups), [pathname, visibleGroups]);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let initial: Record<string, boolean>;
    try {
      const saved = localStorage.getItem("retreat.nav.groups");
      initial = saved ? (JSON.parse(saved) as Record<string, boolean>) : Object.fromEntries(visibleGroups.map((group) => [group.name, groupDefaultOpen(group, active?.group.name ?? null)]));
    } catch {
      initial = Object.fromEntries(visibleGroups.map((group) => [group.name, groupDefaultOpen(group, active?.group.name ?? null)]));
    }
    setOpenGroups(initial);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!active) return;
    setOpenGroups((current) => {
      if (current[active.group.name]) return current;
      const next = { ...current, [active.group.name]: true };
      localStorage.setItem("retreat.nav.groups", JSON.stringify(next));
      return next;
    });
  }, [active]);

  function toggleGroup(group: NavGroup) {
    setOpenGroups((current) => {
      const next = { ...current, [group.name]: !(current[group.name] ?? groupDefaultOpen(group, active?.group.name ?? null)) };
      localStorage.setItem("retreat.nav.groups", JSON.stringify(next));
      return next;
    });
  }

  if (!visibleGroups.length) return <p className="px-3 py-4 text-xs text-sidebar-foreground/55">No modules available.</p>;

  return (
    <nav className="flex flex-col gap-1.5" aria-label="Main navigation">
      {visibleGroups.map((group, groupIndex) => {
        const groupActive = active?.group.name === group.name;
        const open = mounted ? (openGroups[group.name] ?? groupDefaultOpen(group, active?.group.name ?? null)) : groupDefaultOpen(group, active?.group.name ?? null);
        return (
          <div key={group.name} className={groupIndex > 0 ? "pt-2" : ""}>
            {groupIndex > 0 && <div className="mx-3 mb-2 h-px bg-white/[0.06]" />}
            {!collapsed && group.items.length > 1 ? (
              <button
                type="button"
                onClick={() => toggleGroup(group)}
                aria-expanded={open}
                className={`flex min-h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-[10px] font-bold uppercase tracking-[0.18em] transition-colors ${groupActive ? "text-sidebar-primary" : "text-sidebar-foreground/58 hover:text-sidebar-foreground/70"}`}
              >
                <span className="min-w-0 flex-1 truncate">{group.name}</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-0" : "-rotate-90"}`} />
              </button>
            ) : !collapsed ? <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-sidebar-foreground/58">{group.name}</p> : null}

            {(collapsed || open || group.items.length === 1) && (
              <div className="mt-1 space-y-0.5">
                {group.items.map((item) => {
                  const isActive = active?.item.href === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed ? item.name : undefined}
                      aria-current={isActive ? "page" : undefined}
                      className={`group relative flex min-h-10 items-center gap-2.5 rounded-[10px] text-[13px] font-medium transition-all duration-200 ${collapsed ? "justify-center px-2" : "px-3"} ${isActive ? "bg-white/[0.08] text-white shadow-[inset_0_0_0_1px_rgba(184,138,68,0.16)]" : "text-sidebar-foreground/68 hover:bg-white/[0.045] hover:text-white"}`}
                    >
                      {isActive && <span aria-hidden="true" className="absolute left-0 h-4 w-[2px] rounded-r-full bg-sidebar-primary" />}
                      <Icon className={`h-[17px] w-[17px] shrink-0 transition-colors ${isActive ? "text-sidebar-primary" : "text-sidebar-foreground/60 group-hover:text-sidebar-foreground/80"}`} />
                      {!collapsed && <span className="truncate">{item.name}</span>}
                      {!collapsed && isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-sidebar-primary" />}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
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
    <aside className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-300 ease-out lg:flex ${effective ? "w-[78px]" : "w-[276px]"}`}>
      <div className="relative flex h-[76px] items-center gap-3 border-b border-sidebar-border px-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.8)]">
          <img src="/deeper-life-bible-church-logo.jpg" alt="Deeper Life Bible Church logo" className="h-full w-full object-contain" />
        </div>
        {!effective && (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold tracking-[0.015em] text-white">December 2026 Retreat</p>
            <p className="mt-0.5 truncate text-[10px] font-medium uppercase tracking-[0.16em] text-sidebar-foreground/58">Operations suite</p>
          </div>
        )}
      </div>

      <div className="nav-scrollbar flex-1 overflow-y-auto px-3 py-5">
        <NavLinks permissions={permissions} collapsed={effective} />
      </div>

      <div className="border-t border-sidebar-border p-3">
        {!effective ? (
          <div className="mb-3 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.035] px-3 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sidebar-primary/15 text-[11px] font-bold tracking-wide text-sidebar-primary ring-1 ring-sidebar-primary/20">{initials(user.name)}</span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-white">{user.name}</p>
              <p className="truncate text-[10px] text-sidebar-foreground/60">{user.email}</p>
              <p className="mt-1 truncate text-[9px] font-bold uppercase tracking-[0.15em] text-sidebar-primary/80">{user.role.replaceAll("_", " ")}</p>
            </div>
          </div>
        ) : <div className="mb-3 flex justify-center"><span title={user.name} className="flex h-9 w-9 items-center justify-center rounded-full bg-sidebar-primary/15 text-[11px] font-bold text-sidebar-primary ring-1 ring-sidebar-primary/20">{initials(user.name)}</span></div>}
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => void signOut({ callbackUrl: "/login" })} title="Log out" className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-[12px] font-medium text-sidebar-foreground/55 transition hover:bg-white/[0.06] hover:text-white">
            <LogOut className="h-4 w-4" />{!effective && <span>Log out</span>}
          </button>
          <button type="button" onClick={toggle} aria-label={effective ? "Expand navigation" : "Collapse navigation"} className="flex h-10 w-10 items-center justify-center rounded-lg text-sidebar-foreground/60 transition hover:bg-white/[0.06] hover:text-white">
            {effective ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </aside>
  );
}

export { NavLinks };
