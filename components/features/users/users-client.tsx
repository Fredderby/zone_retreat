"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { invalidateFor } from "@/lib/query/keys";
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

const roles = ["SUPER_ADMIN", "ADMIN", "REGISTRATION_OFFICER", "CATERING_OFFICER", "VIEWER"];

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
    <div className="mx-auto max-w-6xl px-5 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">User Management</h1>
          <p className="mt-1 text-sm text-slate-500">Create accounts and assign portal permissions.</p>
        </div>
      </div>

      {message && <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">{message}</div>}

      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-800">
          <UserPlus className="h-4 w-4" /> Create user
        </h2>
        <form onSubmit={createUser} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input required placeholder="Full name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} className="h-10 rounded-lg border border-slate-300 px-3 text-sm" />
          <input required type="email" placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className="h-10 rounded-lg border border-slate-300 px-3 text-sm" />
          <input required type="password" minLength={12} placeholder="Password (12+ chars)" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="h-10 rounded-lg border border-slate-300 px-3 text-sm" />
          <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className="h-10 rounded-lg border border-slate-300 px-3 text-sm">
            {roles.map((role) => <option key={role}>{role}</option>)}
          </select>
          <button type="submit" disabled={busy} className="h-10 rounded-lg bg-[#0b1f3a] text-sm font-semibold text-white disabled:opacity-60">
            {busy ? <LoaderCircle className="mx-auto h-4 w-4 animate-spin" /> : "Create account"}
          </button>
        </form>
      </div>

      {tokenFor && token && (
        <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-5">
          <p className="text-sm font-semibold text-amber-900">One-time reset link for this user</p>
          <p className="mt-1 text-xs text-amber-800">Copy it now. It disappears when you close this panel and expires in 30 minutes.</p>
          <code className="mt-3 block break-all rounded-lg bg-white p-3 text-xs text-slate-800">
            {window.location.origin}/reset-password?token={token}
          </code>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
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
                <td className="p-3 text-slate-500">{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "—"}</td>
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
