export const FIELD_KEYS = [
  "timestamp",
  "email",
  "fullName",
  "gender",
  "ageGroup",
  "contactNumber",
  "whatsappNumber",
  "residentialArea",
  "localAssembly",
  "district",
  "regionGroup",
  "departmentUnit",
  "churchStatus",
  "intention",
  "attendanceMode",
  "partialAttendanceDays",
  "hasDependants",
  "dependantsCount",
  "allergies",
  "allergensSpecified",
  "avoidances",
  "accommodation",
  "accommodationDetails",
  "assistance",
  "assistanceDetails",
] as const;

export type FieldKey = (typeof FIELD_KEYS)[number];
export type TriStateValue = "NONE_REPORTED" | "REPORTED" | "UNKNOWN";

const headerAliases: Record<FieldKey, string[]> = {
  timestamp: ["timestamp", "submission timestamp", "time"],
  email: ["email address", "email"],
  fullName: ["full name", "name"],
  gender: ["gender", "sex"],
  ageGroup: ["age group", "age"],
  contactNumber: ["contact number", "primary contact number", "contact number (primary)", "contact"],
  whatsappNumber: ["whatsapp number (if different)", "whatsapp number", "whatsapp", "whatsapp number if different"],
  residentialArea: ["residential area/town", "residential area", "residential area / town", "area/town", "town"],
  localAssembly: ["local assembly", "assembly"],
  district: ["district"],
  regionGroup: ["region/group", "region / group", "region group", "region", "group"],
  departmentUnit: ["department/unit (if applicable)", "department/unit", "department / unit (if applicable)", "department unit", "department", "unit", "enter your role in the church", "role in the church", "role status", "role"],
  churchStatus: ["your status", "church status", "status", "select your category", "category"],
  intention: [
    "do you intend to participate in the december 2026 retreat?",
    "do you intend to participate in the december 2026 retreat",
    "intention to participate",
    "intention",
  ],
  attendanceMode: ["will you be attending the entire retreat?", "will you be attending the entire retreat", "attendance mode"],
  partialAttendanceDays: [
    "if partially indicate the days you intend to attend",
    "if partially, indicate the days you intend to attend",
    "if partially, indicate which days you intend to attend",
    "partial attendance days",
    "partial days",
  ],
  hasDependants: [
    "are you registering any dependants or children alongside you?",
    "are you registering any dependants or children alongside you",
    "has dependants",
    "registering dependants",
  ],
  dependantsCount: [
    "if yes indicate the number of dependants/children",
    "if yes, indicate the number of dependants/children",
    "if yes please specify the number of dependants/children",
    "number of dependants/children",
    "dependants count",
    "number of dependants",
  ],
  allergies: ["do you have any food allergies or ingredients you cannot consume?", "do you have any food allergies or ingredients you cannot consume", "food allergies", "allergies"],
  allergensSpecified: [
    "if yes please specify your food allergies or ingredients",
    "if yes, please specify your food allergies or ingredients",
    "specific allergens",
    "allergens specified",
    "food allergies or ingredients",
  ],
  avoidances: [
    "are there any particular foods or ingredients that should be avoided when preparing your meals?",
    "are there any particular foods or ingredients that should be avoided when preparing your meals",
    "foods or ingredients to avoid",
    "foods to avoid",
    "avoidances",
  ],
  accommodation: ["do you have any special accommodation needs?", "do you have any special accommodation needs", "special accommodation needs", "accommodation needs", "accommodation"],
  accommodationDetails: [
    "if yes please specify your special accommodation needs",
    "if yes, please specify your special accommodation needs",
    "special accommodation needs required",
    "accommodation details",
    "accommodation requirements",
  ],
  assistance: ["do you require any special assistance during the retreat?", "do you require any special assistance during the retreat", "special assistance", "assistance"],
  assistanceDetails: [
    "if yes please specify the special assistance required",
    "if yes, please specify the special assistance required",
    "special assistance required",
    "assistance details",
  ],
};

function canonical(header: string): string {
  return header
    .replace(/^\s*\d+\s*\.\s*/, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\s*\?\s*$/, "");
}

const aliasLookup = new Map<string, FieldKey>();
for (const key of FIELD_KEYS) {
  aliasLookup.set(canonical(key), key);
  for (const alias of headerAliases[key]) aliasLookup.set(canonical(alias), key);
}

export function normalizeName(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizePhone(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  const compact = raw.replace(/[^\d+]/g, "");
  if (!compact.replace(/\+/g, "")) return null;

  if (compact.startsWith("+233")) return `0${compact.slice(4)}`;
  const plusStripped = compact.replace(/\+/g, "");
  if (plusStripped.startsWith("233")) return `0${plusStripped.slice(3)}`;
  if (plusStripped.startsWith("0")) return plusStripped;
  return plusStripped;
}

export function normalizeHeader(value: string): FieldKey | null {
  if (!value) return null;
  return aliasLookup.get(canonical(value)) ?? null;
}

export function normalizeAgeGroup(value: string): string {
  return value.normalize("NFKC").replace(/[–—−]/g, "-").replace(/\s+/g, " ").trim();
}

export function parseTimestamp(value: string): Date | null {
  const raw = value.trim();
  if (!raw) return null;

  const us = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM))?$/i);
  if (us) {
    let hours = Number(us[4]);
    const meridiem = us[7]?.toUpperCase();
    if (meridiem === "PM" && hours < 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;
    const date = new Date(Number(us[3]), Number(us[1]) - 1, Number(us[2]), hours, Number(us[5]), Number(us[6] ?? 0));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function classifyTristate(value: unknown): TriStateValue {
  if (value === null || value === undefined) return "UNKNOWN";
  const v = String(value).trim().toLowerCase();
  if (!v) return "UNKNOWN";

  const unknown = new Set(["n/a", "n.a", "na", "n.a.", "n.a. ", "not applicable", "not answered", "not specified", "none given", "unclear", "unknown", "-", "--", "nil"]);
  if (unknown.has(v)) return "UNKNOWN";

  const negatives = ["no", "none", "nothing", "nil", "no allergies", "no known allergies", "no food allergies", "no special requirements", "no requirements", "n/a known"];
  if (negatives.includes(v) || v.startsWith("no ") || v.startsWith("no,") || v.startsWith("no -")) return "NONE_REPORTED";

  return "REPORTED";
}
