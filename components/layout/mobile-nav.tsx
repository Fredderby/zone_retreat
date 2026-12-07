"use client";

import { useState } from "react";
import { LogOut, Menu } from "lucide-react";
import { signOut } from "next-auth/react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { initials } from "./navigation";
import { NavLinks } from "./sidebar";

export function MobileNav({ permissions, user }: { permissions: string[]; user: { name: string; role: string } }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger aria-label="Open navigation" className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-white/60 text-[var(--foreground)] shadow-sm transition hover:bg-white lg:hidden"><Menu className="h-5 w-5" /></SheetTrigger>
      <SheetContent side="left" className="flex w-[288px] flex-col border-sidebar-border bg-sidebar p-0 text-sidebar-foreground">
        <div className="flex h-[76px] items-center gap-3 border-b border-sidebar-border px-4">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5"><img src="/deeper-life-bible-church-logo.jpg" alt="Deeper Life Bible Church logo" className="h-full w-full object-contain" /></div>
          <div className="min-w-0"><SheetTitle className="truncate text-[13px] font-semibold text-white">December 2026 Retreat</SheetTitle><p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-sidebar-foreground/58">Operations suite</p></div>
        </div>
        <div className="nav-scrollbar flex-1 overflow-y-auto px-3 py-5"><NavLinks permissions={permissions} onNavigate={() => setOpen(false)} /></div>
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.035] px-3 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sidebar-primary/15 text-[11px] font-bold text-sidebar-primary ring-1 ring-sidebar-primary/20">{initials(user.name)}</span>
            <div className="min-w-0"><p className="truncate text-[13px] font-semibold text-white">{user.name}</p><p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.15em] text-sidebar-primary/80">{user.role.replaceAll("_", " ")}</p></div>
          </div>
          <button type="button" onClick={() => void signOut({ callbackUrl: "/login" })} className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg text-[12px] font-medium text-sidebar-foreground/55 transition hover:bg-white/[0.06] hover:text-white"><LogOut className="h-4 w-4" />Log out</button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
