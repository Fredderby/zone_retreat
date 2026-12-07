"use client";

import { useQuery } from "@tanstack/react-query";
import { FIELD_KEYS, type FieldKey } from "@/lib/normalize";

const labels: Record<FieldKey, string> = { timestamp: "Timestamp", email: "Email", fullName: "Full Name", gender: "Gender", ageGroup: "Age Group", contactNumber: "Contact Number", whatsappNumber: "WhatsApp", residentialArea: "Residential Area/Town", localAssembly: "Local Assembly", district: "District", regionGroup: "Region/Group", departmentUnit: "Role / Department", churchStatus: "Category / Status", intention: "Intention", attendanceMode: "Attendance Mode", partialAttendanceDays: "Partial Days", hasDependants: "Dependants", dependantsCount: "Dependant Count", allergies: "Food Allergies", allergensSpecified: "Specific Allergens", avoidances: "Foods/Ingredients to Avoid", accommodation: "Special Accommodation Needs", accommodationDetails: "Accommodation Details", assistance: "Special Assistance", assistanceDetails: "Assistance Details" };

export function DietDetail({ id }: { id: string }) {
  const query = useQuery({ queryKey: ["diet-detail", id], queryFn: async () => { const r = await fetch(`/api/diet/${id}`); if (!r.ok) throw new Error("Could not load details"); return r.json(); } });
  if (query.isLoading) return <p className="p-4 text-sm text-slate-500">Loading all registration details…</p>;
  if (query.isError) return <p className="p-4 text-sm text-red-700">Could not load details.</p>;
  const fields: Record<string, string> = query.data?.originalFields ?? {};
  return <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4"><dl className="grid gap-3 sm:grid-cols-2">{FIELD_KEYS.map((key) => <div key={key} className="min-w-0"><dt className="text-xs font-semibold text-slate-500">{labels[key]}</dt><dd className="mt-0.5 break-words text-sm text-slate-900">{fields[key] || <span className="text-slate-400">Response missing or unclear</span>}</dd></div>)}</dl></div>;
}
