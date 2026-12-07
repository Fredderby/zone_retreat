"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { NavLinks } from "./sidebar";

export function MobileNav({ permissions }: { permissions: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open navigation"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white text-slate-600 lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </SheetTrigger>
      <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground">
        <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-4">
          <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-white p-1">
            <img src="/logo.jpg" alt="December 2026 Retreat logo" className="h-full w-full object-contain" />
          </div>
          <div>
            <SheetTitle className="text-sm font-bold tracking-wide text-white">DECEMBER 2026 RETREAT</SheetTitle>
            <p className="text-[11px] text-sidebar-foreground/60">Registration Portal</p>
          </div>
        </div>
        <div className="p-3">
          <NavLinks permissions={permissions} onNavigate={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
