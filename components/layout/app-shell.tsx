import { Sidebar, type ShellUser } from "./sidebar";
import { Topbar } from "./topbar";

export function AppShell({
  children,
  user,
  permissions,
}: {
  children: React.ReactNode;
  user: ShellUser;
  permissions: string[];
}) {
  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-hidden bg-background">
      <Sidebar user={user} permissions={permissions} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar permissions={permissions} userName={user.name} />
        <main className="flex-1 px-4 py-5 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
