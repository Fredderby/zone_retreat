"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { invalidateFor } from "@/lib/query/keys";
import { PageHeader } from "@/components/layout/page-header";
import { MobileBadge, MobileCard, MobileCardList, MobileCardState } from "@/components/features/common/mobile-cards";
import { formatUtcDateTime } from "@/lib/format";
import { KeyRound, LoaderCircle, UserPlus, UserRoundX } from "lucide-react";

type UserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

const roles = ["SUPER_ADMIN", "ADMIN", "REGISTRATION_OFFICER", "VERIFIER", "CATERING_OFFICER", "VIEWER"];

const ROLE_SUMMARY: Record<string, string> = {
  SUPER_ADMIN: "Full system, user and security administration",
  ADMIN: "Manage users, registrations and settings",
  REGISTRATION_OFFICER: "Create and manage registrations and check-in",
  VERIFIER: "Verify registrations and attendee records",
  CATERING_OFFICER: "Manage catering counts and meal distribution",
  VIEWER: "Read-only access to reports and registrations",
};

function roleSummary(role: string): string { return ROLE_SUMMARY[role] ?? "Server-defined access"; }
function initials(value: string): string { return value.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "?"; }

export function UserCards({
  users,
  busy,
  onIssueToken,
  onRoleChange,
  onDeactivate,
}: {
  users: UserRow[];
  busy: boolean;
  onIssueToken: (id: string) => void;
  onRoleChange: (id: string, role: string) => void;
  onDeactivate: (id: string) => void;
}) {
  return (
    <MobileCardList label="Users as cards">
      {!users.length ? (
        <MobileCardState state="empty" message="No user accounts yet." />
      ) : users.map((user) => (
        <MobileCard
          key={user.id}
          title={user.name}
          subtitle={user.role}
          initials={initials(user.name)}
          badge={<MobileBadge tone={user.active ? "emerald" : "slate"}>{user.active ? "Active" : "Inactive"}</MobileBadge>}
          fields={[
            { label: "Email", value: user.email, breakAll: true },
            { label: "Permissions", value: roleSummary(user.role) },
            { label: "Last login", value: formatUtcDateTime(user.lastLoginAt) },
          ]}
          actions={
            <div className="flex w-full flex-col gap-2">
              <label className="flex w-full flex-col gap-1">
                <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400">Role</span>
                <select
                  value={user.role}
                  disabled={busy}
                  onChange={(event) => onRoleChange(user.id, event.target.value)}
                  aria-label={`Role for ${user.name}`}
                  className="premium-input min-h-11 w-full px-2 text-[11px] font-semibold disabled:opacity-50"
                >
                  {roles.map((role) => <option key={role}>{role}</option>)}
                </select>
              </label>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => onIssueToken(user.id)}
                  disabled={busy}
                  aria-label={`Issue reset token for ${user.name}`}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[0.65rem] border border-sky-200 px-3 text-[11px] font-bold text-blue-700 transition hover:bg-sky-50 disabled:opacity-50"
                >
                  <KeyRound className="h-4 w-4" />Issue reset token
                </button>
                <button
                  type="button"
                  onClick={() => onDeactivate(user.id)}
                  disabled={busy || !user.active}
                  aria-label={`Deactivate ${user.name}`}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[0.65rem] border border-rose-200 px-3 text-[11px] font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-40"
                >
                  <UserRoundX className="h-4 w-4" />Deactivate
                </button>
              </div>
            </div>
          }
        />
      ))}
    </MobileCardList>
  );
}

export function UsersClient({ users: initial }: { users: UserRow[] }) {
  const [users, setUsers] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "VIEWER" });
  const [tokenFor, setTokenFor] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const queryClient = useQueryClient();

  async function refresh() {
    const response = await fetch("/api/users");
    if (response.ok) setUsers(await response.json());
  }

  async function createUser(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const response = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    });
    setBusy(false);
    if (response.ok) {
      setMessage("User created.");
      setNewUser({ name: "", email: "", password: "", role: "VIEWER" });
      await invalidateFor("user", queryClient); await refresh();
    } else setMessage("Could not create user. Check the details and try again.");
  }

  async function updateUser(id: string, data: { role?: string; active?: boolean }) {
    setBusy(true);
    const response = await fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    setBusy(false);
    setMessage(response.ok ? "User updated." : "Could not update user.");
    if (response.ok) { await invalidateFor("user", queryClient); await refresh(); }
  }

  async function issueToken(id: string) {
    setBusy(true);
    const response = await fetch("/api/users/reset-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: id }),
    });
    setBusy(false);
    if (response.ok) {
      const body = await response.json();
      setToken(body.token); setTokenFor(id); await invalidateFor("user", queryClient);
    } else setMessage("Could not issue a reset token.");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-1 py-2">
      <PageHeader eyebrow="Access control" title="User Management" description="Create accounts, assign server-enforced permissions and issue single-use reset links." meta={<><span>{users.length.toLocaleString()} accounts</span><span className="h-1 w-1 rounded-full bg-[var(--border)]" /><span>Role-based access</span></>} />

      {message && <div className="rounded-xl border border-[#e5d1b1] bg-[#fbf3e5] p-3 text-sm text-[#745329]">{message}</div>}

      <div className="premium-card p-5">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-800">
          <UserPlus className="h-4 w-4" /> Create user
        </h2>
        <form onSubmit={createUser} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input required placeholder="Full name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} className="premium-input h-10 px-3 text-sm" />
          <input required type="email" placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className="premium-input h-10 px-3 text-sm" />
          <input required type="password" minLength={12} placeholder="Password (12+ chars)" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="premium-input h-10 px-3 text-sm" />
          <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className="premium-input h-10 px-3 text-sm">
            {roles.map((role) => <option key={role}>{role}</option>)}
          </select>
          <button type="submit" disabled={busy} className="h-10 rounded-lg bg-[var(--primary)] text-sm font-semibold text-[var(--primary-foreground)] shadow-sm disabled:opacity-60">
            {busy ? <LoaderCircle className="mx-auto h-4 w-4 animate-spin" /> : "Create account"}
          </button>
        </form>
      </div>

      {tokenFor && token && (
        <div className="rounded-xl border border-amber-300/80 bg-amber-50/80 p-5">
          <p className="text-sm font-semibold text-amber-900">One-time reset link for this user</p>
          <p className="mt-1 text-xs text-amber-800">Copy it now. It disappears when you close this panel and expires in 30 minutes.</p>
          <code className="mt-3 block break-all rounded-lg border border-amber-200 bg-white/80 p-3 text-xs text-slate-800">
            {window.location.origin}/reset-password?token={token}
          </code>
        </div>
      )}

      <UserCards
        users={users}
        busy={busy}
        onIssueToken={(id) => void issueToken(id)}
        onRoleChange={(id, role) => { if (confirm("Change this user's role?")) void updateUser(id, { role }); }}
        onDeactivate={(id) => { if (confirm("Deactivate this user?")) void updateUser(id, { active: false }); }}
      />

      <div className="executive-table-wrap hidden 2xl:block">
        <table className="executive-table min-w-[760px]">
          <thead>
            <tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">Status</th><th className="p-3">Last login</th><th className="p-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50/60">
                <td className="p-3 font-medium text-slate-800">{user.name}</td>
                <td className="p-3 text-slate-600">{user.email}</td>
                <td className="p-3">
                  <select
                    value={user.role}
                    disabled={busy}
                    onChange={(e) => { if (confirm("Change this user's role?")) void updateUser(user.id, { role: e.target.value }); }}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  >
                    {roles.map((role) => <option key={role}>{role}</option>)}
                  </select>
                </td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${user.active ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-600"}`}>
                    {user.active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="p-3 whitespace-nowrap text-slate-500">{formatUtcDateTime(user.lastLoginAt)}</td>
                <td className="p-3">
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => issueToken(user.id)} disabled={busy} title="Issue reset token" className="rounded-lg border border-slate-200 p-2 text-blue-700 hover:bg-blue-50">
                      <KeyRound className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => { if (confirm("Deactivate this user?")) void updateUser(user.id, { active: false }); }} disabled={busy || !user.active} title="Deactivate" className="rounded-lg border border-slate-200 p-2 text-red-700 hover:bg-red-50 disabled:opacity-40">
                      <UserRoundX className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
