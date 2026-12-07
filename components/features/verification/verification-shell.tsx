"use client";

import { useState } from "react";
import { VerificationTable } from "./verification-table";

export function VerificationShell() {
  const [compact, setCompact] = useState(false);
  return <VerificationTable compact={compact} onToggleCompact={() => setCompact((value) => !value)} />;
}
