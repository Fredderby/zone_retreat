import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getSessionUser } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/rbac";

export default async function DashboardGroupLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const permissions = [...PERMISSIONS[user.role]];
  return (
    <AppShell
      user={{ name: user.name, email: user.email, role: user.role }}
      permissions={permissions}
    >
      {children}
    </AppShell>
  );
}
