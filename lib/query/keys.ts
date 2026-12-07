import type { QueryClient } from "@tanstack/react-query";

export const queryKeys = {
  registrations: ["registrations"] as const,
  dashboard: ["dashboard"] as const,
  analytics: ["analytics"] as const,
  verification: ["verification"] as const,
  diet: ["diet"] as const,
  backups: ["backups"] as const,
  reviews: ["reviews"] as const,
  users: ["users"] as const,
  audit: ["audit"] as const,
};

export type InvalidationEvent = "import" | "edit" | "verify" | "reverse" | "review" | "backup" | "restore" | "user";

const allRegistrationDerived = [queryKeys.registrations, queryKeys.dashboard, queryKeys.analytics, queryKeys.verification, queryKeys.diet, queryKeys.reviews, queryKeys.audit];

const invalidations: Record<InvalidationEvent, readonly (readonly string[])[]> = {
  import: [...allRegistrationDerived],
  edit: [queryKeys.registrations, queryKeys.dashboard, queryKeys.analytics, queryKeys.verification, queryKeys.diet, queryKeys.audit],
  verify: [queryKeys.verification, queryKeys.dashboard, queryKeys.analytics, queryKeys.registrations, queryKeys.audit],
  reverse: [queryKeys.verification, queryKeys.dashboard, queryKeys.analytics, queryKeys.registrations, queryKeys.audit],
  review: [...allRegistrationDerived],
  backup: [queryKeys.backups, queryKeys.audit],
  restore: [queryKeys.registrations, queryKeys.dashboard, queryKeys.analytics, queryKeys.verification, queryKeys.diet, queryKeys.backups, queryKeys.reviews, queryKeys.users, queryKeys.audit],
  user: [queryKeys.users, queryKeys.audit],
};

export async function invalidateFor(event: InvalidationEvent, queryClient: QueryClient): Promise<void> { await Promise.all(invalidations[event].map((queryKey) => queryClient.invalidateQueries({ queryKey }))); }
