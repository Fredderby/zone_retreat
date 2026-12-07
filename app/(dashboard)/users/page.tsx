import { redirect } from "next/navigation";
import { UsersClient } from "@/components/features/users/users-client";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";

export const metadata = { title: "User Management — December 2026 Retreat" };

export default async function UsersPage() {
  let allowed = false;
  try {
    await requirePermission("users:read");
    allowed = true;
  } catch {
    // Handled below with a redirect.
  }
  if (!allowed) redirect("/dashboard");

  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <UsersClient
      users={users.map((u) => ({
        ...u,
        lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
        createdAt: u.createdAt.toISOString(),
      }))}
    />
  );
}
