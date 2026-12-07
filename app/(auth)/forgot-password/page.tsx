import Link from "next/link";
import { ArrowLeft, KeyRound } from "lucide-react";

export const metadata = { title: "Reset password — December 2026 Retreat" };

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5">
        <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Reset your password</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Accounts on this portal are issued by an administrator. To reset a password, ask a
          SUPER_ADMIN to generate a single-use reset link from <strong>User Management</strong>.
          The link is valid for 30 minutes and can only be used once.
        </p>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          Never share your password or reset link. If you did not request a reset, contact the
          registration team immediately.
        </p>
        <Link
          href="/login"
          className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      </div>
    </main>
  );
}
