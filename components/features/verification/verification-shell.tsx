"use client";

import { useState } from "react";
import { TabletSmartphone } from "lucide-react";
import { VerificationTable } from "./verification-table";

export function VerificationShell() {
  const [compact, setCompact] = useState(false);
  return <><div className="mx-auto max-w-[1500px] px-1 pt-2"><button type="button" onClick={() => setCompact((v) => !v)} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700"><TabletSmartphone className="h-4 w-4" />{compact ? "Exit compact mode" : "Compact mode"}</button></div><VerificationTable compact={compact} /></>;
}
