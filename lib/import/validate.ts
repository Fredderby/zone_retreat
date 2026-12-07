import type { RawRow } from "./parse";

export type RowValidation = { index: number; errors: string[] };

const emailShape = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRows(rows: RawRow[]): RowValidation[] {
  return rows.map((row) => {
    const errors: string[] = [];
    if (!row.values.fullName?.trim()) errors.push("Full name is required.");
    if (row.values.email?.trim() && !emailShape.test(row.values.email.trim())) errors.push("Email address is invalid.");
    // Missing contact numbers are a HELD_FOR_REVIEW condition, not an invalid row.
    return { index: row.index, errors };
  });
}
