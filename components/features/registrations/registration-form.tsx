"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Pencil } from "lucide-react";
import { useForm, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FIELD_KEYS, type FieldKey } from "@/lib/normalize";
import { registrationEditSchema, type RegistrationEditInput } from "@/lib/validation/registration";

const labels: Record<FieldKey, string> = {
  timestamp: "Timestamp", email: "Email Address", fullName: "Full Name", gender: "Gender", ageGroup: "Age Group",
  contactNumber: "Contact Number", whatsappNumber: "WhatsApp Number (if different)", residentialArea: "Residential Area/Town",
  localAssembly: "Local Assembly", district: "District", regionGroup: "Region/Group", departmentUnit: "Department/Unit (if applicable)",
  churchStatus: "Your Status", intention: "Do you intend to participate in the December 2026 Retreat?", attendanceMode: "Will you be attending the entire retreat?",
  partialAttendanceDays: "If partially indicate the days you intend to attend", hasDependants: "Are you registering any dependants or children alongside you?",
  dependantsCount: "If yes indicate the number of dependants/children", allergies: "Do you have any food allergies or ingredients you cannot consume?",
  allergensSpecified: "If yes please specify your food allergies or ingredients", avoidances: "Are there any particular foods or ingredients that should be avoided when preparing your meals?",
  accommodation: "Do you have any special accommodation needs?", accommodationDetails: "If yes please specify your special accommodation needs",
  assistance: "Do you require any special assistance during the retreat?", assistanceDetails: "If yes please specify the special assistance required",
};

const longFields = new Set(["partialAttendanceDays", "allergensSpecified", "avoidances", "accommodationDetails", "assistanceDetails", "residentialArea"]);

const schema = registrationEditSchema.extend({ fullName: z.string().trim().min(1, "Full name is required.").max(255) });

export function RegistrationForm({ id, initialValues }: { id: string; initialValues: Record<FieldKey, string> }) {
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegistrationEditInput>({
    resolver: zodResolver(schema) as Resolver<RegistrationEditInput>,
    defaultValues: initialValues,
  });

  const submit = async (values: RegistrationEditInput) => {
    setSaving(true);
    try {
      const response = await fetch(`/api/registrations/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values satisfies RegistrationEditInput) });
      if (!response.ok) throw new Error("Could not save registration.");
      toast.success("Registration updated.");
      await queryClient.invalidateQueries({ queryKey: ["registrations"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["analytics"] });
      await queryClient.invalidateQueries({ queryKey: ["verification"] });
      await queryClient.invalidateQueries({ queryKey: ["diet"] });
      router.refresh();
    } catch { toast.error("Could not save registration."); }
    finally { setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold"><Pencil className="h-4 w-4" />Edit registration</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELD_KEYS.map((key) => <label key={key} className={`block text-sm ${longFields.has(key) ? "sm:col-span-2" : ""}`}><span className="mb-1.5 block font-medium text-slate-700">{labels[key]}</span>{longFields.has(key) ? <textarea className="min-h-20 w-full rounded-lg border border-slate-300 px-3 py-2 text-black" {...register(key)} /> : <input type={key === "email" ? "email" : key === "timestamp" ? "text" : "text"} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-black" {...register(key)} />}{errors[key] && <p className="mt-1 text-xs text-red-600">{String(errors[key]?.message ?? "Invalid value")}</p>}</label>)}
      </div>
      <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="submit" disabled={isSubmitting || saving} className="inline-flex items-center gap-2 rounded-lg bg-[#0b1f3a] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{(isSubmitting || saving) && <LoaderCircle className="h-4 w-4 animate-spin" />}Save changes</button></div>
    </form>
  );
}
