import { BadgeCheck, CalendarDays, ShieldCheck, UserCheck, Users } from "lucide-react";
import { isNonMemberRole } from "@/lib/membership";

export type RegistrationPrintColumn = { key: string; label: string };
export type RegistrationPrintRow = Record<string, string | number | boolean | null>;
export type RegistrationPrintData = {
  rows: RegistrationPrintRow[];
  columns: RegistrationPrintColumn[];
  filters: string[];
  generatedAt: string;
};

const FIRST_PAGE_ROWS = 20;
const LATER_PAGE_ROWS = 25;
const COLUMN_WEIGHTS: Record<string, number> = {
  fullNameRaw: 19,
  gender: 7,
  ageGroup: 9,
  contactRaw: 12,
  regionGroupRaw: 15,
  departmentUnit: 15,
  churchStatusRaw: 9,
  verificationStatus: 10,
};

function formatGenerated(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}
function text(value: unknown, fallback = "—"): string {
  const trimmed = String(value ?? "").trim();
  return trimmed || fallback;
}
function formatGender(value: unknown): "Male" | "Female" | "Other" | "Unknown" {
  const normalized = text(value, "UNKNOWN").toUpperCase();
  if (normalized === "MALE") return "Male";
  if (normalized === "FEMALE") return "Female";
  if (normalized === "OTHER") return "Other";
  return "Unknown";
}
function isVerified(value: unknown): boolean {
  return text(value, "UNVERIFIED").toUpperCase() === "VERIFIED";
}
function paginate(rows: RegistrationPrintRow[]): RegistrationPrintRow[][] {
  if (rows.length === 0) return [[]];
  const first = rows.slice(0, FIRST_PAGE_ROWS);
  const rest = rows.slice(FIRST_PAGE_ROWS);
  const pages: RegistrationPrintRow[][] = [first];
  for (let index = 0; index < rest.length; index += LATER_PAGE_ROWS) {
    pages.push(rest.slice(index, index + LATER_PAGE_ROWS));
  }
  return pages;
}
function columnWidths(columns: RegistrationPrintColumn[]): string[] {
  const weights = columns.map((column) => COLUMN_WEIGHTS[column.key] ?? 10);
  const total = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  return weights.map((weight) => `${(weight / total) * 100}%`);
}

function Cell({ column, row }: { column: RegistrationPrintColumn; row: RegistrationPrintRow }) {
  const value = row[column.key];
  if (column.key === "fullNameRaw") {
    return <span className="block truncate text-[8.5px] font-bold text-slate-900">{text(value, "Unnamed registration")}</span>;
  }
  if (column.key === "gender") {
    const gender = formatGender(value);
    const tone = gender === "Male" ? "border-blue-200 bg-blue-50 text-blue-700" : gender === "Female" ? "border-rose-200 bg-rose-50 text-rose-700" : gender === "Other" ? "border-violet-200 bg-violet-50 text-violet-700" : "border-slate-200 bg-slate-50 text-slate-600";
    return <span className={`inline-flex rounded-full border px-1.5 py-0.5 text-[7px] font-bold leading-none ${tone}`}>{gender}</span>;
  }
  if (column.key === "churchStatusRaw") {
    return <span className="inline-flex max-w-full truncate rounded-full border border-sky-100 bg-sky-50 px-1.5 py-0.5 text-[7px] font-bold leading-none text-sky-700">{text(value)}</span>;
  }
  if (column.key === "verificationStatus") {
    const verified = isVerified(value);
    return <span className={`inline-flex rounded-full border px-1.5 py-0.5 text-[7px] font-bold leading-none ${verified ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700"}`}>{verified ? "Verified" : "Pending"}</span>;
  }
  if (column.key === "contactRaw") {
    return <span className="block truncate font-mono text-[7.5px] tabular-nums text-slate-600">{text(value)}</span>;
  }
  return <span className="block truncate text-[8px] text-slate-600">{text(value)}</span>;
}

export function RegistrationPrintDocument({ data }: { data: RegistrationPrintData }) {
  const { rows, columns, filters, generatedAt } = data;
  const pages = paginate(rows);
  const widths = columnWidths(columns);
  const members = rows.reduce((count, row) => count + (isNonMemberRole(row.departmentUnit as string | null | undefined) ? 0 : 1), 0);
  const nonMembers = rows.length - members;
  const verified = rows.reduce((count, row) => count + (isVerified(row.verificationStatus) ? 1 : 0), 0);
  const pending = rows.length - verified;
  const generated = formatGenerated(generatedAt);
  const summary = [
    { label: "Total records", value: rows.length.toLocaleString(), hint: filters.length ? "Matching current filters" : "All registrations", icon: Users, tone: "from-[#0b1f3a] to-[#1d4ed8]" },
    { label: "Members", value: members.toLocaleString(), hint: "All roles except Non-member", icon: Users, tone: "from-sky-500 to-blue-600" },
    { label: "Non-members", value: nonMembers.toLocaleString(), hint: "Explicit Non-member role", icon: UserCheck, tone: "from-slate-600 to-slate-800" },
    { label: "Verified", value: verified.toLocaleString(), hint: `${pending.toLocaleString()} pending verification`, icon: BadgeCheck, tone: "from-emerald-500 to-teal-600" },
  ];

  return (
    <div className="registration-print-doc" aria-label="Printable members info export">
      <style>{`@page { size: A4 landscape; margin: 0; }`}</style>
      {pages.map((pageRows, pageIndex) => (
        <section key={pageIndex} className="registration-sheet">
          {pageIndex === 0 ? (
            <>
              <div className="relative mb-2 overflow-hidden rounded-[10px] bg-gradient-to-br from-[#0b1f3a] via-[#123a70] to-[#1d4ed8] px-4 py-3 text-white">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(255,255,255,.45)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.45)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(to_bottom_right,black,transparent_75%)]" />
                <div className="relative flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1 shadow-[0_10px_20px_-12px_rgba(0,0,0,.6)]"><img src="/deeper-life-bible-church-logo.jpg" alt="Deeper Life Bible Church logo" width={36} height={36} className="h-full w-full object-contain" /></span>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[6.5px] font-bold uppercase tracking-[0.2em] text-sky-200"><span className="h-1 w-1 rounded-full bg-sky-300" aria-hidden="true" />Members Info · Registration register</p>
                      <h1 className="mt-0.5 text-[19px] font-semibold leading-none tracking-[-0.03em]">December 2026 Retreat</h1>
                      <p className="mt-1 text-[8px] leading-none text-sky-100/80">Filtered member register export{columns.length < 8 ? ` · ${columns.length} selected columns` : ""}</p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-[7.5px] font-medium leading-relaxed text-sky-100/85">
                    <p>Generated <strong className="font-semibold text-white">{generated}</strong></p>
                    <p>{rows.length.toLocaleString()} record{rows.length === 1 ? "" : "s"} · {pages.length} page{pages.length === 1 ? "" : "s"}</p>
                  </div>
                </div>
              </div>

              <div className="mb-2 grid grid-cols-4 gap-2">
                {summary.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="relative overflow-hidden rounded-[8px] border border-[#dbe7f4] bg-white px-2.5 py-2 shadow-[0_8px_18px_-16px_rgba(15,31,51,.4)]">
                      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-sky-400 via-blue-600 to-cyan-400" />
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[6.5px] font-bold uppercase tracking-[0.12em] text-slate-500">{item.label}</p>
                          <p className="mt-0.5 text-[18px] font-black leading-none tabular-nums tracking-[-0.03em] text-slate-950">{item.value}</p>
                          <p className="mt-0.5 truncate text-[6.5px] font-medium text-slate-400">{item.hint}</p>
                        </div>
                        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br ${item.tone} text-white`} aria-hidden="true"><Icon className="h-3 w-3" /></span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mb-2 flex flex-wrap items-center gap-1.5 rounded-[8px] border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-[7px] font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1 font-bold uppercase tracking-[0.1em] text-slate-400"><CalendarDays className="h-2.5 w-2.5" aria-hidden="true" />Filters</span>
                {filters.length ? filters.map((filter) => <span key={filter} className="rounded-full border border-sky-200 bg-white px-2 py-0.5 text-sky-700">{filter}</span>) : <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-600">All registrations</span>}
                <span className="ml-auto text-[6.5px] font-medium text-slate-400">Columns: {columns.map((column) => column.label).join(" · ")}</span>
              </div>
            </>
          ) : (
            <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white p-0.5"><img src="/deeper-life-bible-church-logo.jpg" alt="Deeper Life Bible Church logo" width={24} height={24} className="h-full w-full object-contain" /></span>
                <div>
                  <p className="text-[8.5px] font-black uppercase tracking-[0.14em] text-slate-900">December 2026 Retreat · Members Info Register</p>
                  <p className="text-[6.5px] font-medium text-slate-400">Generated {generated} · {rows.length.toLocaleString()} records · {columns.length} columns</p>
                </div>
              </div>
              <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[7px] font-bold uppercase tracking-[0.1em] text-sky-700">Page {pageIndex + 1} of {pages.length}</span>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-hidden">
            {rows.length === 0 ? (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-[10px] border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600" aria-hidden="true"><ShieldCheck className="h-4 w-4" /></span>
                <p className="mt-2 text-[11px] font-bold text-slate-800">No registrations match these filters</p>
                <p className="mt-1 text-[8.5px] text-slate-500">Adjust or clear the active filters and export again.</p>
              </div>
            ) : (
              <table className="registration-print-table w-full table-fixed border-collapse">
                <colgroup>{columns.map((column, index) => <col key={column.key} style={{ width: widths[index] }} />)}</colgroup>
                <thead>
                  <tr className="bg-[#0b1f3a] text-white">
                    {columns.map((column) => <th key={column.key} scope="col" className="border-r border-white/10 px-1.5 py-1.5 text-left text-[6.5px] font-black uppercase tracking-[0.08em] text-sky-100 last:border-r-0">{column.label}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((row, rowIndex) => (
                    <tr key={String(row.id ?? `${pageIndex}-${rowIndex}`)} className={rowIndex % 2 === 0 ? "bg-white" : "bg-[#f6faff]"}>
                      {columns.map((column) => <td key={column.key} className="border-b border-slate-100 px-1.5 align-middle"><Cell column={column} row={row} /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between border-t border-slate-200 pt-1.5 text-[6.5px] font-medium text-slate-400">
            <span>Deeper Life Bible Church · December 2026 Retreat · Members Info · Confidential — for internal leadership review</span>
            <span className="shrink-0 font-bold text-slate-500">Page {pageIndex + 1} of {pages.length}</span>
          </div>
        </section>
      ))}
    </div>
  );
}
