"use client";

import { useState } from "react";
import { VerificationTable } from "./verification-table";

export function VerificationShell({ canReverse = false }: { canReverse?: boolean }) {
  const [compact, setCompact] = useState(false);
  return <VerificationTable compact={compact} canReverse={canReverse} onToggleCompact={() => setCompact((value) => !value)} />;
}
