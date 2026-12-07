"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { ChevronRight, Circle } from "lucide-react";
import { MobileNav } from "./mobile-nav";
import { findActiveNavigation, initials, visibleNavigationGroups } from "./navigation";

export function Topbar({ permissions, userName, userRole }: { permissions: string[]; userName: string; userRole: string }) {
  const pathname = usePathname();
  const visibleGroups = useMemo(() => visibleNavigationGroups(permissions), [permissions]);
  const active = useMemo(() => findActiveNavigation(pathname, visibleGroups), [pathname, visibleGroups]);
  const title = active?.item.name ?? "December 2026 Retreat";
  const group = active?.group.name ?? "Portal";

  return (
    <header className="sticky top-0 z-30 flex h-[76px] shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[rgba(248,251,255,0.88)] px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <MobileNav permissions={permissions} user={{ name: userName, role: userRole }} />
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
            <span>Portal</span><ChevronRight className="h-3 w-3 opacity-50" /><span className="truncate">{group}</span>
          </nav>
          <p className="mt-1 truncate text-[15px] font-semibold tracking-[-0.02em] text-[var(--foreground)]">{title}</p>
        </div>
      </div>
      <div className="flex items-center gap-3 sm:gap-4">
        <span className="hidden items-center gap-2 rounded-full border border-[var(--border)] bg-white/55 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-foreground)] md:inline-flex"><Circle className="h-1.5 w-1.5 fill-emerald-600 text-emerald-600" /> Live workspace</span>
        <div className="hidden h-8 w-px bg-[var(--border)] sm:block" />
        <div className="flex items-center gap-2.5">
          <div className="hidden text-right sm:block"><p className="max-w-40 truncate text-[12px] font-semibold text-[var(--foreground)]">{userName}</p><p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--secondary)]">{userRole.replaceAll("_", " ")}</p></div>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--primary)] text-[10px] font-bold tracking-wide text-[var(--primary-foreground)] shadow-sm ring-4 ring-white/55">{initials(userName)}</span>
        </div>
      </div>
    </header>
  );
}
