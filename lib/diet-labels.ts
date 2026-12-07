export type DietTriState = "NONE_REPORTED" | "REPORTED" | "UNKNOWN";
export const DIET_LABELS = { NONE_REPORTED: "No reported dietary requirements", REPORTED: "Dietary requirements reported", UNKNOWN: "Response missing or unclear" } as const;
export function dietLabel(status: DietTriState | string | null | undefined): string { return DIET_LABELS[status === "REPORTED" || status === "NONE_REPORTED" ? status : "UNKNOWN"]; }
