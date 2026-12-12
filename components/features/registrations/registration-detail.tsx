"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import type { FieldKey } from "@/lib/normalize";
import { registrationToRaw } from "@/lib/validation/registration";
import { RegistrationForm } from "./registration-form";

type RegistrationRow = { [key: string]: string | number | boolean | null };

const sections: { title: string; fields: [FieldKey, string][]; extra?: [string, string][] }[] = [
  { title: "Personal Information", fields: [["timestamp", "Timestamp"], ["fullName", "Full Name"], ["gender", "Gender"], ["ageGroup", "Age Group"]] },
  { title: "Contact Information", fields: [["email", "Email Address"], ["contactNumber", "Contact Number"], ["whatsappNumber", "WhatsApp Number (if different)"], ["residentialArea", "Residential Area/Town"]] },
  { title: "Church Information", fields: [["localAssembly", "Local Assembly"], ["district", "District"], ["regionGroup", "Region/Group"], ["departmentUnit", "Role status"], ["churchStatus", "Category"]] },
  { title: "Attendance Information", fields: [["intention", "Do you intend to participate in the December 2026 Retreat?"], ["attendanceMode", "Will you be attending the entire retreat?"], ["partialAttendanceDays", "If partially indicate the days you intend to attend"]] },
  { title: "Dependants Information", fields: [["hasDependants", "Are you registering any dependants or children alongside you?"], ["dependantsCount", "If yes indicate the number of dependants/children"]] },
  { title: "Food Allergies and Dietary Requirements", fields: [["allergies", "Do you have any food allergies or ingredients you cannot consume?"], ["allergensSpecified", "If yes please specify your food allergies or ingredients"], ["avoidances", "Are there any particular foods or ingredients that should be avoided when preparing your meals?"]] },
  { title: "Accommodation Requirements", fields: [["accommodation", "Do you have any special accommodation needs?"], ["accommodationDetails", "If yes please specify your special accommodation needs"]] },
  { title: "Special Assistance Requirements", fields: [["assistance", "Do you require any special assistance during the retreat?"], ["assistanceDetails", "If yes please specify the special assistance required"]] },
  { title: "Verification Information", fields: [], extra: [["registrationCode", "Registration ID"], ["verificationStatus", "Verification Status"], ["verifiedAt", "Verification Date"], ["verifiedByName", "Verified By"], ["createdAt", "Registration Date"], ["updatedAt", "Last Updated"], ["submittedAt", "Submitted At"], ["source", "Source"]] },
];

function value(v: unknown): string { if (v === null || v === undefined || v === "") return "Response missing or unclear"; return String(v); }

export function RegistrationDetail({ registration, canEdit = false }: { registration: RegistrationRow; canEdit?: boolean }) {
  const [editing, setEditing] = useState(false);
  const raw = registrationToRaw(registration);
  return (
    <>
      <div className="premium-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--secondary)]">{String(registration.registrationCode ?? registration.id)}</p><h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em]">{String(registration.fullNameRaw ?? "Registration")}</h1><p className="mt-1 text-sm text-slate-500">All 25 original registration answers are retained.</p></div>{canEdit && <button type="button" onClick={() => setEditing((v) => !v)} className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-white px-4 py-2 text-sm font-semibold shadow-sm transition hover:bg-[#f7faff]"><Pencil className="h-4 w-4 text-[var(--secondary)]" />Edit Registration</button>}</div>
      </div>

      {editing && canEdit ? <RegistrationForm id={String(registration.id)} initialValues={raw} /> : sections.map((section) => <section key={section.title} className="premium-card p-5"><h2 className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--foreground)]"><span className="h-3 w-[2px] rounded-full bg-[var(--secondary)]" />{section.title}</h2><dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">{section.fields.map(([field, label]) => <div key={field} className="min-w-0 border-b border-[#eaf0f7] pb-3"><dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm leading-relaxed text-slate-900">{value(raw[field])}</dd></div>)}{section.extra?.map(([field, label]) => <div key={field} className="min-w-0 border-b border-[#eaf0f7] pb-3"><dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm leading-relaxed text-slate-900">{value(registration[field])}</dd></div>)}</dl></section>)}
    </>
  );
}
