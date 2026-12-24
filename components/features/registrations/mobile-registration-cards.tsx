"use client";

import { ArrowDown, ArrowUp, ChevronRight, Trash2 } from "lucide-react";
import { MobileBadge, MobileCard, MobileCardList, MobileCardState } from "@/components/features/common/mobile-cards";

type MobileRow = { [key: string]: string | number | boolean | null };

const SORT_OPTIONS = [
  ["fullName", "Full name"],
  ["gender", "Gender"],
  ["ageGroup", "Age group"],
  ["contactNumber", "Contact"],
  ["regionGroup", "Group"],
  ["verificationStatus", "Verification"],
] as const;

function cell(value: unknown, fallback = "—"): string { return String(value ?? "").trim() || fallback; }
function initials(value: string): string { return value.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "?"; }
function formatGender(value: unknown): string {
  const normalized = cell(value, "UNKNOWN").toUpperCase();
  if (normalized === "MALE") return "Male";
  if (normalized === "FEMALE") return "Female";
  if (normalized === "OTHER") return "Other";
  return "Unknown";
}
function genderTone(value: string): string {
  if (value === "Male") return "border border-blue-200 bg-blue-50 text-blue-700";
  if (value === "Female") return "border border-rose-200 bg-rose-50 text-rose-700";
  if (value === "Other") return "border border-violet-200 bg-violet-50 text-violet-700";
  return "border border-slate-200 bg-slate-50 text-slate-600";
}

export function MobileRegistrationCards({
  rows,
  sort,
  order,
  onSort,
  onToggleOrder,
  loading = false,
  error = false,
  canDelete = false,
  onDelete,
}: {
  rows: MobileRow[];
  sort: string;
  order: string;
  onSort: (key: string) => void;
  onToggleOrder: () => void;
  loading?: boolean;
  error?: boolean;
  canDelete?: boolean;
  onDelete?: (row: MobileRow) => void;
}) {
  return (
    <MobileCardList label="Registrations as cards">
      <div className="col-span-full flex items-center justify-between gap-2 rounded-[1rem] border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 shadow-sm">
        <div className="flex min-w-0 items-center gap-2 text-[11px] font-semibold text-slate-500"><ChevronRight className="h-3.5 w-3.5 shrink-0 text-sky-500" aria-hidden="true" />Sort members</div>
        <div className="flex shrink-0 items-center gap-2">
          <label className="relative block">
            <span className="sr-only">Sort members by</span>
            <select value={sort} onChange={(event) => onSort(event.target.value)} className="premium-input h-10 min-w-[8.75rem] px-2.5 pr-7 text-[11px] font-semibold">
              {SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <button type="button" onClick={onToggleOrder} aria-label={order === "asc" ? "Sort descending" : "Sort ascending"} className="inline-flex h-10 w-10 items-center justify-center rounded-[0.65rem] border border-[var(--border)] bg-white text-slate-600 shadow-sm transition hover:border-sky-300 hover:text-sky-700">
            {order === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {loading ? <MobileCardState state="loading" message="Loading registrations…" />
        : error ? <MobileCardState state="error" message="Registrations could not be loaded." />
        : !rows.length ? <MobileCardState state="empty" message="No registrations match these filters." />
        : rows.map((row) => {
          const name = cell(row.fullNameRaw, "Unnamed registration");
          const verified = cell(row.verificationStatus, "UNVERIFIED").toUpperCase() === "VERIFIED";
          return (
            <MobileCard
              key={String(row.id)}
              title={name}
              subtitle={cell(row.registrationCode, String(row.id))}
              initials={initials(name)}
              badge={<MobileBadge tone={verified ? "emerald" : "amber"}>{verified ? "Verified" : "Pending"}</MobileBadge>}
              fields={[
                { label: "Gender", value: <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${genderTone(formatGender(row.gender))}`}>{formatGender(row.gender)}</span> },
                { label: "Age group", value: cell(row.ageGroup) },
                { label: "Contact", value: cell(row.contactRaw), breakAll: true },
                { label: "Group", value: cell(row.regionGroupRaw) },
                { label: "Role status", value: cell(row.departmentUnit) },
                { label: "Category", value: cell(row.churchStatusRaw) },
              ]}
              href={`/registrations/${String(row.id)}`}
              actions={canDelete && onDelete ? <button type="button" onClick={() => onDelete(row)} aria-label={`Delete ${name}`} title="Delete registration" className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-red-200 bg-white text-red-700 shadow-sm transition hover:bg-red-50"><Trash2 className="h-4 w-4" aria-hidden="true" /></button> : undefined}
            />
          );
        })}
    </MobileCardList>
  );
}
