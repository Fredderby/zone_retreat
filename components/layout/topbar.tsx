"use client";

import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { MobileNav } from "./mobile-nav";
import { navItems } from "./sidebar";

export function Topbar({ permissions, userName }: { permissions: string[]; userName: string }) {
  const pathname = usePathname();
  const match = [...navItems]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const title = match?.name ?? "December 2026 Retreat";

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-white/90 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <MobileNav permissions={permissions} />
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-slate-900">{title}</h1>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-slate-500">
            <span>Portal</span>
            <ChevronRight className="h-3 w-3" />
            <span className="truncate">{title}</span>
          </nav>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-slate-800">{userName}</p>
          <p className="text-xs text-slate-500">December 2026 Retreat</p>
        </div>
      </div>
    </header>
  );
}
