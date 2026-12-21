export type DietTriState = "NONE_REPORTED" | "REPORTED" | "UNKNOWN";
export type DietStatusDomain = "allergies" | "avoidances" | "accommodation" | "assistance";

export const DIET_LABELS = { NONE_REPORTED: "No reported dietary requirements", REPORTED: "Dietary requirements reported", UNKNOWN: "Response missing or unclear" } as const;

export const DOMAIN_STATUS_LABELS: Record<DietStatusDomain, Record<DietTriState, string>> = {
  allergies: { REPORTED: "Food allergies reported", NONE_REPORTED: "No food allergies reported", UNKNOWN: "Response missing or unclear" },
  avoidances: { REPORTED: "Foods to avoid reported", NONE_REPORTED: "No foods to avoid reported", UNKNOWN: "Response missing or unclear" },
  accommodation: { REPORTED: "Accommodation needs reported", NONE_REPORTED: "No accommodation needs reported", UNKNOWN: "Response missing or unclear" },
  assistance: { REPORTED: "Special assistance requested", NONE_REPORTED: "No special assistance requested", UNKNOWN: "Response missing or unclear" },
};

function statusKey(status: DietTriState | string | null | undefined): DietTriState {
  return status === "REPORTED" || status === "NONE_REPORTED" ? status : "UNKNOWN";
}

export function dietLabel(status: DietTriState | string | null | undefined, domain?: DietStatusDomain): string {
  const key = statusKey(status);
  return domain ? DOMAIN_STATUS_LABELS[domain][key] : DIET_LABELS[key];
}
