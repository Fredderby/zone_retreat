/**
 * Membership status is derived from the role/department field:
 * every role counts as a Member except an explicit "Non-Member" value
 * (including spacing/hyphen/underscore/case variants).
 */
export function normalizeMembershipRole(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/[\s_-]+/g, " ").trim();
}

export function isNonMemberRole(value: string | null | undefined): boolean {
  return normalizeMembershipRole(value) === "non member";
}

export function membershipStatus(value: string | null | undefined): "MEMBER" | "NON_MEMBER" {
  return isNonMemberRole(value) ? "NON_MEMBER" : "MEMBER";
}

export function membershipLabel(value: string | null | undefined): "Member" | "Non-member" {
  return isNonMemberRole(value) ? "Non-member" : "Member";
}
